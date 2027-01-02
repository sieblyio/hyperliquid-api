import type { WebsocketMessageEvent } from '../../types/websockets/ws-events.js';
import type { WsKey } from '../../types/websockets/ws-general.js';
import type { WebsocketSubscription } from '../../types/websockets/ws-subscriptions.js';
import { HyperliquidWebSocketError } from './errors.js';

export interface WebsocketStreamOptions {
  /** Stop iteration gracefully, discarding unread messages. */
  signal?: AbortSignal;
  /** Maximum number of unread messages. Default: 1000. */
  maxBufferSize?: number;
  /**
   * What to do when the consumer falls behind. Default: 'error'.
   * Dropping messages can lose trades or incremental updates.
   */
  overflow?: 'drop-newest' | 'drop-oldest' | 'error';
  /** Resolve readable aliases such as HYPE/USDC with nameToCoin(). Default: false. */
  resolveAliases?: boolean;
  /** Finish after yielding this many messages and release the subscriptions. */
  maxMessages?: number;
}

/** A single-consumer asynchronous stream returned by WebsocketClient. */
export interface WebsocketStream<T> extends AsyncIterableIterator<T> {
  /** Messages discarded by the drop-oldest or drop-newest overflow policy. */
  readonly droppedCount: number;
  /** Finish the stream and release its subscriptions without closing the client. */
  close(): Promise<void>;
}

type StreamChannel<S extends WebsocketSubscription> = S extends unknown
  ? S['type'] extends 'userEvents'
    ? 'user'
    : S['type'] extends 'activeAssetCtx'
      ? 'activeAssetCtx' | 'activeSpotAssetCtx'
      : S['type']
  : never;

/** Original message envelope, narrowed to the subscriptions of a merged stream. */
export type WebsocketStreamMessage<S extends WebsocketSubscription> = Extract<
  WebsocketMessageEvent,
  { channel: StreamChannel<S> }
>;

export interface StreamTopic {
  id: string;
  wsKey: WsKey;
  subscription: WebsocketSubscription;
}

export interface StreamConsumer {
  readonly topics: readonly StreamTopic[];
  receive(event: WebsocketMessageEvent): void;
  terminate(error?: { value: unknown }, release?: boolean): void;
}

export interface WebsocketStreamHost {
  readonly autoReconnect: boolean;
  track(consumer: StreamConsumer): void;
  untrack(consumer: StreamConsumer): void;
  normalise(subscription: WebsocketSubscription): StreamTopic;
  resolve(name: string): Promise<string>;
  acquire(topic: StreamTopic, consumer: StreamConsumer): Promise<void>;
  release(topic: StreamTopic, consumer: StreamConsumer): void;
}

function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

/** Return the matching message, filtering trades to the requested market. */
export function matchStreamMessage(
  topic: StreamTopic,
  event: WebsocketMessageEvent,
): WebsocketMessageEvent | undefined {
  const s = topic.subscription;
  const channel = s.type === 'userEvents' ? 'user' : s.type;
  if (
    event.wsKey !== topic.wsKey ||
    (event.channel !== channel &&
      !(s.type === 'activeAssetCtx' && event.channel === 'activeSpotAssetCtx'))
  ) {
    return undefined;
  }
  if (s.type === 'trades') {
    if (event.channel !== 'trades') return undefined;
    const trades = event.data.filter((trade) => trade.coin === s.coin);
    if (!trades.length) return undefined;
    return trades.length === event.data.length
      ? event
      : { ...event, data: trades };
  }
  const data = record(event.data);
  if (!data) return event;
  if ('coin' in s && s.type !== 'candle' && data.coin !== s.coin)
    return undefined;
  if (s.type === 'candle' && (data.s !== s.coin || data.i !== s.interval)) {
    return undefined;
  }
  if (s.type === 'l2') {
    // Incremental and compressed updates do not always identify their market.
    const snapshot = record(data.s);
    if (snapshot && snapshot.coin !== s.c) return undefined;
  }
  if (
    'user' in s &&
    typeof data.user === 'string' &&
    data.user.toLowerCase() !== s.user.trim().toLowerCase()
  ) {
    return undefined;
  }
  if (
    s.type === 'allMids' ||
    s.type === 'assetCtxs' ||
    s.type === 'clearinghouseState' ||
    s.type === 'openOrders' ||
    s.type === 'twapStates'
  ) {
    const dex = typeof data.dex === 'string' ? data.dex : '';
    if (dex !== (s.dex ?? '')) return undefined;
  }
  return event;
}

interface Waiter<T> {
  resolve(result: IteratorResult<T>): void;
  reject(error: unknown): void;
}

function positiveInteger(value: number, name: string): number {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(name + ' must be a positive safe integer.');
  }
  return value;
}

const done = <T>(): IteratorResult<T> => ({ done: true, value: undefined });

export class WebsocketStreamController<T> implements WebsocketStream<T> {
  private readonly original: WebsocketSubscription[];

  private readonly settings: WebsocketStreamOptions;

  private readonly capacity: number;

  private readonly overflow: NonNullable<WebsocketStreamOptions['overflow']>;

  private currentTopics: StreamTopic[] = [];

  private acquired: StreamTopic[] = [];

  private queue: T[] = [];

  private head = 0;

  private waiters: Waiter<T>[] = [];

  private started = false;

  private ended = false;

  private delivered = 0;

  private dropped = 0;

  private failure: { value: unknown } | undefined;

  private readonly onAbort = () => this.terminate();

  constructor(
    private readonly host: WebsocketStreamHost,
    subscriptions: readonly WebsocketSubscription[],
    private readonly transform: (event: WebsocketMessageEvent) => T,
    options: WebsocketStreamOptions,
  ) {
    if (!subscriptions.length) {
      throw new RangeError(
        'A WebSocket stream requires at least one subscription.',
      );
    }
    this.original = subscriptions.map((subscription) => ({ ...subscription }));
    this.settings = { ...options };
    this.capacity = positiveInteger(
      options.maxBufferSize ?? 1000,
      'maxBufferSize',
    );
    if (options.maxMessages !== undefined) {
      positiveInteger(options.maxMessages, 'maxMessages');
    }
    this.overflow = options.overflow ?? 'error';
    if (!['error', 'drop-oldest', 'drop-newest'].includes(this.overflow)) {
      throw new RangeError('Unknown WebSocket stream overflow policy.');
    }
    // Validate JSON fields before the caller starts iterating.
    for (const subscription of this.original) host.normalise(subscription);
  }

  get topics(): readonly StreamTopic[] {
    return this.currentTopics;
  }

  get droppedCount(): number {
    return this.dropped;
  }

  [Symbol.asyncIterator](): AsyncIterableIterator<T> {
    return this;
  }

  next(): Promise<IteratorResult<T>> {
    if (!this.started && !this.ended) {
      this.started = true;
      if (this.settings.signal?.aborted) {
        this.terminate();
      } else {
        this.settings.signal?.addEventListener('abort', this.onAbort, {
          once: true,
        });
        this.host.track(this);
        void this.start();
      }
    }
    if (this.head < this.queue.length) {
      return Promise.resolve(this.yieldValue(this.shift()));
    }
    if (this.ended) {
      if (this.failure) {
        const error = this.failure.value;
        this.failure = undefined;
        return Promise.reject(error);
      }
      return Promise.resolve(done<T>());
    }
    return new Promise<IteratorResult<T>>((resolve, reject) => {
      this.waiters.push({ resolve, reject });
    });
  }

  async return(): Promise<IteratorResult<T>> {
    this.terminate();
    return done<T>();
  }

  async throw(error?: unknown): Promise<IteratorResult<T>> {
    this.terminate();
    throw error;
  }

  async close(): Promise<void> {
    this.terminate();
  }

  private async start(): Promise<void> {
    try {
      const subscriptions = await Promise.all(
        this.original.map(
          async (subscription): Promise<WebsocketSubscription> => {
            if (!this.settings.resolveAliases) return subscription;
            if ('coin' in subscription) {
              return {
                ...subscription,
                coin: await this.host.resolve(subscription.coin),
              };
            }
            if (subscription.type === 'l2') {
              return {
                ...subscription,
                c: await this.host.resolve(subscription.c),
              };
            }
            return subscription;
          },
        ),
      );
      if (this.ended) return;
      const topics = new Map<string, StreamTopic>();
      for (const subscription of subscriptions) {
        const topic = this.host.normalise(subscription);
        topics.set(topic.id, topic);
      }
      this.currentTopics = [...topics.values()];
      for (const topic of this.currentTopics) {
        if (this.ended) break;
        this.acquired.push(topic);
        void this.host.acquire(topic, this).catch((error: unknown) => {
          if (!this.ended && !this.host.autoReconnect) {
            this.terminate({ value: error });
          }
        });
      }
    } catch (error) {
      if (!this.ended) this.terminate({ value: error });
    }
  }

  receive(event: WebsocketMessageEvent): void {
    if (this.ended) return;
    let matched: WebsocketMessageEvent | undefined;
    for (const topic of this.currentTopics) {
      const result = matchStreamMessage(topic, event);
      if (!result) continue;
      if (!matched) {
        matched = result;
      } else if (
        matched.channel === 'trades' &&
        result.channel === 'trades' &&
        event.channel === 'trades'
      ) {
        const included = new Set([...matched.data, ...result.data]);
        matched = {
          ...event,
          data: event.data.filter((trade) => included.has(trade)),
        };
      }
    }
    if (!matched) return;
    const value = this.transform(matched);
    const waiter = this.waiters.shift();
    if (waiter) {
      waiter.resolve(this.yieldValue(value));
      return;
    }
    if (this.queue.length - this.head >= this.capacity) {
      this.dropped += this.overflow === 'error' ? 0 : 1;
      if (this.overflow === 'error') {
        this.queue = [];
        this.head = 0;
        this.terminate({
          value: new HyperliquidWebSocketError(
            'Hyperliquid WebSocket stream buffer is full. Consume messages faster or change maxBufferSize or overflow.',
          ),
        });
        return;
      }
      if (this.overflow === 'drop-newest') return;
      this.shift();
    }
    this.queue.push(value);
  }

  terminate(initialError?: { value: unknown }, release = true): void {
    if (this.ended && initialError) return;
    let error = initialError;
    const wasEnded = this.ended;
    this.ended = true;
    this.settings.signal?.removeEventListener('abort', this.onAbort);
    if (!wasEnded) {
      this.host.untrack(this);
      const acquired = this.acquired;
      this.acquired = [];
      if (release) {
        let cleanupError: { value: unknown } | undefined;
        for (const topic of acquired) {
          try {
            this.host.release(topic, this);
          } catch (cause) {
            cleanupError ??= { value: cause };
          }
        }
        if (cleanupError && !error) error = cleanupError;
      }
    }
    if (error) {
      this.failure = error;
    } else {
      this.queue = [];
      this.head = 0;
      this.failure = undefined;
    }
    const waiters = this.waiters;
    this.waiters = [];
    for (const waiter of waiters) {
      if (this.failure) {
        const failure = this.failure.value;
        this.failure = undefined;
        waiter.reject(failure);
      } else {
        waiter.resolve(done<T>());
      }
    }
  }

  private yieldValue(value: T): IteratorResult<T> {
    this.delivered += 1;
    if (
      this.settings.maxMessages !== undefined &&
      this.delivered >= this.settings.maxMessages
    ) {
      this.terminate();
    }
    return { done: false, value };
  }

  private shift(): T {
    const value = this.queue[this.head] as T;
    this.head += 1;
    if (this.head === this.queue.length) {
      this.queue = [];
      this.head = 0;
    } else if (this.head > 1024 && this.head * 2 >= this.queue.length) {
      this.queue = this.queue.slice(this.head);
      this.head = 0;
    }
    return value;
  }
}
