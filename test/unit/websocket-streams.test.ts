import {
  type DefaultLogger,
  WebsocketClient,
  type WsKey,
} from '../../src/index.js';
import { FakeWebSocket } from '../support/fake-websocket.js';

const USER = '0xAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const OTHER = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const LOGGER: DefaultLogger = {
  error: jest.fn(),
  info: jest.fn(),
  trace: jest.fn(),
};

const flush = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

describe('WebsocketClient streams', () => {
  const clients: WebsocketClient[] = [];

  function createClient(autoReconnect = false): WebsocketClient {
    const client = new WebsocketClient(
      {
        autoReconnect,
        reconnectTimeout: 0,
        pingInterval: 0,
        webSocketConstructor: FakeWebSocket,
      },
      LOGGER,
    );
    clients.push(client);
    return client;
  }

  async function openAll(): Promise<void> {
    await flush();
    for (const socket of FakeWebSocket.instances) {
      if (socket.readyState === FakeWebSocket.CONNECTING) socket.open();
    }
    await flush();
  }

  function book(coin: string, time = 1) {
    return { channel: 'l2Book', data: { coin, time, levels: [[], []] } };
  }

  function trade(coin: string) {
    return {
      coin,
      hash: '0x0',
      px: '100',
      side: 'B',
      sz: '1',
      tid: 1,
      time: 1,
      users: [USER, OTHER],
    };
  }

  beforeEach(() => {
    FakeWebSocket.reset();
    jest.clearAllMocks();
  });

  afterEach(() => {
    clients.splice(0).forEach((client) => client.closeAll());
    jest.restoreAllMocks();
  });

  test('subscribes lazily, filters markets and unsubscribes when the loop breaks', async () => {
    const client = createClient();
    const stream = client.stream({ type: 'l2Book', coin: 'BTC' });
    expect(FakeWebSocket.instances).toHaveLength(0);
    const first = stream.next();
    await openAll();
    const socket = FakeWebSocket.instances[0]!;
    socket.message(book('ETH'));
    socket.message(book('BTC', 2));
    await expect(first).resolves.toMatchObject({
      done: false,
      value: { coin: 'BTC', time: 2 },
    });
    socket.message(book('BTC', 3));
    for await (const update of stream) {
      expect(update.time).toBe(3);
      break;
    }
    expect(client.getActiveTopics()).toHaveLength(0);
    expect(client.listenerCount('message')).toBe(0);
    expect(socket.jsonMessages()).toEqual([
      { method: 'subscribe', subscription: { type: 'l2Book', coin: 'BTC' } },
      { method: 'unsubscribe', subscription: { type: 'l2Book', coin: 'BTC' } },
    ]);
  });

  test('shares identical subscriptions and preserves manual subscriptions', async () => {
    const client = createClient();
    const topic = { type: 'l2Book' as const, coin: 'BTC' };
    const one = client.stream(topic);
    const two = client.stream(topic);
    const a = one.next();
    const b = two.next();
    await openAll();
    const socket = FakeWebSocket.instances[0]!;
    socket.message(book('BTC'));
    await Promise.all([a, b]);
    await one.close();
    expect(client.getActiveTopics()).toEqual([topic]);
    await two.close();
    expect(client.getActiveTopics()).toEqual([]);

    await client.subscribe(topic);
    const three = client.stream(topic, { maxMessages: 1 });
    const c = three.next();
    await flush();
    socket.message(book('BTC'));
    await c;
    await expect(three.next()).resolves.toEqual({
      done: true,
      value: undefined,
    });
    expect(client.getActiveTopics()).toEqual([topic]);
    await client.unsubscribe(topic);

    const four = client.stream(topic);
    void four.next();
    await flush();
    await client.subscribe(topic);
    await four.close();
    expect(client.getActiveTopics()).toEqual([topic]);
  });

  test('merges filtered trades, candles and Spot context messages in arrival order', async () => {
    const client = createClient();
    const stream = client.mergeStreams([
      { type: 'trades', coin: 'BTC' },
      { type: 'trades', coin: 'ETH' },
      { type: 'candle', coin: 'BTC', interval: '1m' },
      { type: 'activeAssetCtx', coin: '@107' },
    ] as const);
    const first = stream.next();
    await openAll();
    const socket = FakeWebSocket.instances[0]!;
    socket.message({
      channel: 'trades',
      data: [trade('BTC'), trade('SOL'), trade('ETH')],
    });
    socket.message({ channel: 'candle', data: { s: 'BTC', i: '5m' } });
    socket.message({ channel: 'candle', data: { s: 'BTC', i: '1m' } });
    socket.message({
      channel: 'activeSpotAssetCtx',
      data: { coin: '@107', ctx: {} },
    });
    const initial = await first;
    expect(initial.done).toBe(false);
    if (!initial.done && initial.value.channel === 'trades') {
      expect(initial.value.data.map((item) => item.coin)).toEqual([
        'BTC',
        'ETH',
      ]);
    } else {
      throw new Error('Expected trades');
    }
    await expect(stream.next()).resolves.toMatchObject({
      value: { channel: 'candle', data: { i: '1m' } },
    });
    await expect(stream.next()).resolves.toMatchObject({
      value: { channel: 'activeSpotAssetCtx' },
    });
    await stream.close();
    expect(client.getActiveTopics()).toEqual([]);
  });

  test('separates account and HIP-3 subscriptions and ends only the closed connection', async () => {
    const client = createClient();
    const publicStream = client.mergeStreams([
      { type: 'userFills', user: USER },
      { type: 'clearinghouseState', user: USER, dex: 'xyz' },
    ] as const);
    const userStream = client.stream({ type: 'userEvents', user: USER });
    const p = publicStream.next();
    const u = userStream.next();
    await openAll();
    const find = (type: string) =>
      FakeWebSocket.instances.find((socket) =>
        (
          socket.jsonMessages() as Array<{ subscription?: { type: string } }>
        ).some((message) => message.subscription?.type === type),
      )!;
    const publicSocket = find('userFills');
    const userSocket = find('userEvents');
    publicSocket.message({
      channel: 'userFills',
      data: { user: OTHER, fills: [] },
    });
    publicSocket.message({
      channel: 'clearinghouseState',
      data: { user: USER.toLowerCase(), dex: '', clearinghouseState: {} },
    });
    publicSocket.message({
      channel: 'userFills',
      data: { user: USER.toLowerCase(), fills: [] },
    });
    await expect(p).resolves.toMatchObject({ value: { channel: 'userFills' } });
    userSocket.message({ channel: 'user', data: { fills: [] } });
    await expect(u).resolves.toMatchObject({ value: { fills: [] } });

    const key: WsKey = `user:${USER.toLowerCase()}`;
    client.close(key);
    await expect(userStream.next()).resolves.toMatchObject({ done: true });
    publicSocket.message({
      channel: 'clearinghouseState',
      data: { user: USER.toLowerCase(), dex: 'xyz', clearinghouseState: {} },
    });
    await expect(publicStream.next()).resolves.toMatchObject({
      value: { channel: 'clearinghouseState', data: { dex: 'xyz' } },
    });
  });

  test('applies buffer overflow policies', async () => {
    const client = createClient();
    const topic = { type: 'l2Book' as const, coin: 'BTC' };
    const keeper = client.stream(topic);
    void keeper.next();
    await openAll();
    const socket = FakeWebSocket.instances[0]!;

    const oldest = client.stream(topic, {
      maxBufferSize: 2,
      overflow: 'drop-oldest',
    });
    const newest = client.stream(topic, {
      maxBufferSize: 2,
      overflow: 'drop-newest',
    });
    const strict = client.stream(topic, { maxBufferSize: 2 });
    const initial = [oldest.next(), newest.next(), strict.next()];
    await flush();
    socket.message(book('BTC', 0));
    await Promise.all(initial);
    for (const time of [1, 2, 3]) socket.message(book('BTC', time));
    expect(oldest.droppedCount).toBe(1);
    expect(newest.droppedCount).toBe(1);
    await expect(oldest.next()).resolves.toMatchObject({ value: { time: 2 } });
    await expect(oldest.next()).resolves.toMatchObject({ value: { time: 3 } });
    await expect(newest.next()).resolves.toMatchObject({ value: { time: 1 } });
    await expect(newest.next()).resolves.toMatchObject({ value: { time: 2 } });
    await expect(strict.next()).rejects.toThrow('buffer is full');
    await expect(strict.next()).resolves.toMatchObject({ done: true });
    expect(() => client.stream(topic, { maxBufferSize: 0 })).toThrow(
      RangeError,
    );
    expect(() => client.mergeStreams([])).toThrow(RangeError);
  });

  test('aborts pending reads and resolves aliases before subscribing', async () => {
    const client = createClient();
    const resolve = jest.spyOn(client, 'nameToCoin');
    let finish!: (coin: string) => void;
    resolve.mockImplementationOnce(
      () =>
        new Promise<string>((done) => {
          finish = done;
        }),
    );
    const controller = new AbortController();
    const pending = client
      .stream(
        { type: 'trades', coin: 'HYPE/USDC' },
        { resolveAliases: true, signal: controller.signal },
      )
      .next();
    controller.abort();
    await expect(pending).resolves.toMatchObject({ done: true });
    finish('@107');
    await flush();
    expect(FakeWebSocket.instances).toHaveLength(0);

    resolve.mockResolvedValueOnce('@107');
    const activeController = new AbortController();
    const active = client.stream(
      { type: 'trades', coin: 'HYPE/USDC' },
      { resolveAliases: true, signal: activeController.signal },
    );
    const read = active.next();
    await openAll();
    expect(client.getActiveTopics()).toEqual([
      { type: 'trades', coin: '@107' },
    ]);
    activeController.abort();
    await expect(read).resolves.toMatchObject({ done: true });
    expect(client.getActiveTopics()).toEqual([]);

    const aborted = client.stream(
      { type: 'trades', coin: 'BTC' },
      { signal: activeController.signal },
    );
    await expect(aborted.next()).resolves.toMatchObject({ done: true });

    resolve.mockRejectedValueOnce(new RangeError('Unknown asset'));
    await expect(
      client
        .stream({ type: 'trades', coin: 'unknown' }, { resolveAliases: true })
        .next(),
    ).rejects.toThrow('Unknown asset');
  });

  test('continues across reconnections and reports final disconnections', async () => {
    const client = createClient(true);
    const stream = client.stream({ type: 'l2Book', coin: 'BTC' });
    const first = stream.next();
    await openAll();
    FakeWebSocket.instances[0]!.message(book('BTC', 1));
    await first;
    FakeWebSocket.instances[0]!.serverClose();
    const next = stream.next();
    await new Promise((resolve) => setTimeout(resolve, 10));
    await openAll();
    expect(FakeWebSocket.instances).toHaveLength(2);
    FakeWebSocket.instances[1]!.message(book('BTC', 2));
    await expect(next).resolves.toMatchObject({ value: { time: 2 } });
    const waiting = stream.next();
    client.close();
    await expect(waiting).resolves.toMatchObject({ done: true });

    const disconnected = createClient(false);
    const before = FakeWebSocket.instances.length;
    const finalStream = disconnected.stream({ type: 'l2Book', coin: 'BTC' });
    const finalRead = finalStream.next();
    await openAll();
    FakeWebSocket.instances[before]!.message(book('BTC', 1));
    await finalRead;
    FakeWebSocket.instances[before]!.message(book('BTC', 2));
    FakeWebSocket.instances[before]!.serverClose();
    await expect(finalStream.next()).resolves.toMatchObject({
      value: { time: 2 },
    });
    await expect(finalStream.next()).rejects.toThrow(
      'automatic reconnection is disabled',
    );
  });

  test('ends a stream when its topic is manually unsubscribed', async () => {
    const client = createClient();
    const topic = { type: 'l2Book' as const, coin: 'BTC' };
    const stream = client.mergeStreams([
      topic,
      { type: 'trades', coin: 'ETH' },
    ] as const);
    const read = stream.next();
    await openAll();
    await client.unsubscribe(topic);
    await expect(read).resolves.toMatchObject({ done: true });
    expect(client.getActiveTopics()).toEqual([]);
    expect(client.listenerCount('message')).toBe(0);
  });
});
