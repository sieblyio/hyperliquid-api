import { WebsocketClient } from '../../src/index.js';

// npx tsx examples/Websocket/ws-streams.ts
// Public market data: no wallet or private key is required.
const ws = new WebsocketClient();
const controller = new AbortController();
const stop = () => controller.abort();
process.once('SIGINT', stop);

try {
  const stream = ws.mergeStreams(
    [
      { type: 'l2Book', coin: 'BTC' },
      { type: 'trades', coin: 'HYPE/USDC' },
      { type: 'candle', coin: 'ETH', interval: '1m' },
    ] as const,
    {
      resolveAliases: true,
      signal: controller.signal,
      maxMessages: 20,
    },
  );

  for await (const message of stream) {
    switch (message.channel) {
      case 'l2Book':
        console.log('Order book', message.data.coin, message.data.levels);
        break;
      case 'trades':
        console.log('Trades', message.data);
        break;
      case 'candle':
        console.log('Candle', message.data.s, message.data.c);
        break;
    }
  }
} finally {
  process.off('SIGINT', stop);
  ws.closeAll();
}
