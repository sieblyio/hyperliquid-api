# Hyperliquid TypeScript & JavaScript SDK for REST APIs & WebSockets

[![Build & Test](https://github.com/sieblyio/hyperliquid-api/actions/workflows/e2etest.yml/badge.svg?branch=main)](https://github.com/sieblyio/hyperliquid-api/actions/workflows/e2etest.yml)
[![npm version](https://img.shields.io/npm/v/%40siebly%2Fhyperliquid-api)][1]
[![npm size](https://img.shields.io/bundlephobia/min/%40siebly%2Fhyperliquid-api/latest)][1]
[![npm downloads](https://img.shields.io/npm/dt/%40siebly%2Fhyperliquid-api)][1]
[![license](https://img.shields.io/npm/l/%40siebly%2Fhyperliquid-api)](./LICENSE.md)
[![last commit](https://img.shields.io/github/last-commit/sieblyio/hyperliquid-api)][1]
[![Telegram](https://img.shields.io/badge/chat-on%20telegram-blue.svg)](https://t.me/nodetraders)
[![Hyperliquid Tutorial](https://img.shields.io/badge/Hyperliquid%20Tutorial-siebly.io-blue)](https://siebly.io/sdk/hyperliquid/javascript/tutorial)

<p align="center">
  <a href="https://www.npmjs.com/package/@siebly/hyperliquid-api">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://github.com/sieblyio/hyperliquid-api/blob/main/docs/images/logoDarkMode2.svg?raw=true#gh-dark-mode-only">
      <img alt="SDK Logo" src="https://github.com/sieblyio/hyperliquid-api/blob/main/docs/images/logoBrightMode2.svg?raw=true#gh-light-mode-only">
    </picture>
  </a>
</p>

[1]: https://www.npmjs.com/package/@siebly/hyperliquid-api

Professional TypeScript, JavaScript & Node.js SDK for the Hyperliquid REST APIs, WebSocket APIs & WebSocket Events. Over 4.5 million npm downloads across 10+ SDKs. It runs on all JavaScript runtimes, including Node.js, Bun, Deno, browsers, React Native and Cloudflare Workers.

- REST: one `RestClient` for public market data, account information, trading, transfers, staking, vaults, subaccounts and more.
- WebSockets: `WebsocketClient` for streaming subscriptions, plus `WebsocketAPIClient` for the same promise-driven methods over the WebSocket API.
- Testnet: pass `testnet: true` on `RestClient` or `WebsocketClient`.
- Agent wallets: approve an API wallet with `approveApiWallet()` (Hyperliquid `approveAgent`), and pass `accountAddress` for the master account.
- Typed responses: TypeScript declarations for REST and WebSocket requests and responses. JavaScript works too; TypeScript is recommended.

## Quick start

```ts
import { RestClient, WebsocketClient } from '@siebly/hyperliquid-api';

const client = new RestClient();
const mids = await client.getAllMids();
console.log('BTC mid:', mids.BTC);

const ws = new WebsocketClient();
ws.on('message', (event) => {
  if (event.channel === 'l2Book') console.log(event.data.coin, event.data.levels);
});
await ws.subscribe({ type: 'l2Book', coin: 'BTC' });
```

Read the [Hyperliquid JavaScript tutorial](https://siebly.io/sdk/hyperliquid/javascript/tutorial) and the [SDK docs](https://docs.siebly.com/hyperliquid/). Runnable samples are in the [examples](./examples) folder, including `examples/Rest/rest-public.ts` and `examples/Websocket/ws-public.ts`.

If this SDK saves you time, a star on GitHub helps others find it.

Take a look at our dedicated [Hyperliquid API quickstart guides for major frameworks and JavaScript runtimes](#frameworks--quickstart-guides).

- Complete integration with all Hyperliquid REST APIs & WebSockets, including the WebSocket API.
- Actively maintained with a modern, promise-driven interface.
- TypeScript support with thorough type declarations for API requests and responses, including the WebSocket API.
- JavaScript support. TypeScript is not required, but is definitely recommended.
- Thorough automated tests covering requests, signing, WebSockets, types, and package consumers.
- Proxy support via Axios integration.
- Robust WebSocket consumer integration with configurable heartbeats & automatic reconnect then resubscribe workflows.
  - Event-driven messaging.
  - Smart WebSocket persistence.
    - Automatically detect silent WebSocket disconnections through timed heartbeats.
    - Restore cached subscriptions after reconnecting.
    - Emit a `reconnected` event when a dropped connection is restored.
- WebSocket API integration, with two promise-driven approaches:
  1. Import `WebsocketAPIClient` and use it like the REST API client. Call typed methods and await their responses.
     - See [examples/Websocket/WS-API/ws-api-client.ts](./examples/Websocket/WS-API/ws-api-client.ts).
  2. Use `sendWSAPIRequest(...)` directly when you need raw WebSocket POST access.
     - The method connects requests to responses and returns a promise.
- One `RestClient` for public market data, account information, trading, transfers, staking, vaults, subaccounts, deployer actions, multisig, validators, and borrow/lend.
- MessagePack L1 signing and user-signed EIP-712 actions.
- Private keys and portable `signTypedData` signers.
- CEX-style helpers for market orders, limit orders, market closes, balances, and account summaries.
- Perpetual, spot, HIP-3, and outcome asset resolution using official identifiers and metadata-derived aliases.
- Dual ESM and CommonJS output.
- Browser-safe public REST API calls and public WebSocket subscriptions.
- Active community support & collaboration in telegram: [Node.js Algo Traders](https://t.me/nodetraders).

# Table of Contents

## Overview

- [Quick start](#quick-start)
- [Installation](#installation)
  - [Frameworks & Quickstart Guides](#frameworks--quickstart-guides)
  - [Coming from Other SDKs or AI-Written Code](#coming-from-other-sdks-or-ai-written-code)
- [Documentation](#documentation)
- [Issues & Discussion](#issues--discussion)
- [Related Projects](#related-projects)

## REST API Examples

- [REST API](#rest-api)
- [Edge runtimes / native fetch (optional)](#edge-runtimes--native-fetch-optional)
- [Assets](#assets)
- [Use a viem account, browser wallet or Privy/embedded wallet signer](#use-a-viem-account-browser-wallet-or-privyembedded-wallet-signer)
- [Nonces](#nonces)

## WebSocket Integration & Examples

- [WebSockets](#websockets)
- [WebSocket Subscriptions: Consuming Events](#websocket-subscriptions-consuming-events)
- [WebSocket Streams with Async Iterators](#websocket-streams-with-async-iterators)
- [WebSocket API - Sending Commands via WebSockets](#websocket-api---sending-commands-via-websockets)

## Additional Features

- [Logging](#logging)
  - [Customise Logging](#customise-logging)
  - [Debug HTTP Requests](#debug-http-requests)
- [Raw Methods](#raw-methods)
- [Browser/Frontend Usage](#browserfrontend-usage)
- [Use with LLMs & AI](#use-with-llms--ai)

## Contributing

- [Contributions & Thanks](#contributions--thanks)
- [Licence](#licence)

---

## Installation

```bash
# Node.js 22 or newer, and browser (Vite, React, Next.js), React Native (Expo) and Cloudflare Workers projects
npm install @siebly/hyperliquid-api

# Bun
bun add @siebly/hyperliquid-api

# Deno 2
deno add npm:@siebly/hyperliquid-api
```

### Frameworks & Quickstart Guides

Our complete Hyperliquid SDK supports all the major JavaScript runtimes. For maximum convenience, we've included guides to quickly get you started with the most popular runtimes. If you're not sure how to use this SDK with a runtime or framework not listed here, feel free to [open an issue on GitHub](https://github.com/sieblyio/hyperliquid-api/issues).

| Runtime                    | Details                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend (trading bots)     | Using [Node.js and JavaScript](https://docs.siebly.com/hyperliquid/environments/node.html), [Node.js and TypeScript](https://docs.siebly.com/hyperliquid/environments/typescript.html), [Bun](https://docs.siebly.com/hyperliquid/environments/bun.html), or [Deno](https://docs.siebly.com/hyperliquid/environments/deno.html). This is the recommendation for algorithmic trading systems. |
| Frontend / Web Development | Using [React with Vite](https://docs.siebly.com/hyperliquid/environments/react.html) or [Vite with plain JavaScript](https://docs.siebly.com/hyperliquid/environments/vite.html). Display REST and WebSocket prices in the browser.                                                                                                                                                                          |
| Next.js App Router         | Using the [Next.js App Router](https://docs.siebly.com/hyperliquid/environments/next.html) to serve the price from a Route Handler running on Node.js.                                                                                                                                                                                                                                                               |
| Mobile (iOS & Android)     | Using [React Native with Expo for iOS and Android](https://docs.siebly.com/hyperliquid/environments/expo.html). The example guides you to display the current price of an asset via Hyperliquid and stream updates over WebSockets.                                                                                                                                                                                  |
| Cloudflare Workers         | [Cloudflare Workers](https://docs.siebly.com/hyperliquid/environments/cloudflare-workers.html). Return a public price from a Worker, with a separate example for authenticated orders.                                                                                                                                                                                                                               |

Refer to [runtime compatibility](https://docs.siebly.com/hyperliquid/compatibility.html) for a complete list of runtimes that we've actively tested, including setup guides.

### Coming from Other SDKs or AI-Written Code

Code written from memory by AI assistants, or ported from other Hyperliquid or exchange SDKs, often gets these details wrong:

- **No API key or secret.** Hyperliquid signs with a wallet key. Pass `privateKey` (your API wallet key) and `accountAddress` (the master account or subaccount it trades for). Options such as `key`, `secret` or `apiKey` do not exist. For an external wallet, pass a [custom signer](#custom-signer).
- **Prices and sizes are strings.** Use decimal strings such as `price: '95000'` and `size: '0.001'`. JavaScript numbers are not accepted for decimal fields.
- **Method names follow the REST client, not the raw request type.**

  | Raw Info or Exchange type | `RestClient` method                                                                   |
  | ------------------------- | ------------------------------------------------------------------------------------- |
  | `allMids`                 | `getAllMids()`                                                                        |
  | `l2Book`                  | `getOrderBook()`                                                                      |
  | `meta`                    | `getPerpMetadata()`                                                                   |
  | `metaAndAssetCtxs`        | `getPerpAssetContexts()`                                                              |
  | `clearinghouseState`      | `getPerpAccountSummary()`                                                             |
  | `openOrders`              | `getOpenOrders()`                                                                     |
  | `userFills`               | `getUserFills()`                                                                      |
  | `candleSnapshot`          | `getCandles()`                                                                        |
  | `order`                   | `submitLimitOrder()`, `submitMarketOrder()` or `submitOrder()` for native order wires |
  | `cancel`                  | `cancelOrders()`                                                                      |

- **`GTC` vs `Gtc`.** The `submitLimitOrder()` helper takes `timeInForce: 'GTC'` or `'IOC'` (or `postOnly: true`). The native order wire passed to `submitOrder()` uses Hyperliquid's own casing: `t: { limit: { tif: 'Gtc' } }`, `'Ioc'` or `'Alo'`.
- **Testnet is a client option.** Set `testnet: true` on each client. Changing only a URL does not change the signing network.

## Documentation

The [Hyperliquid SDK documentation](https://docs.siebly.com/hyperliquid/) page covers complete guidance on installation, client setup, public APIs (e.g. market data), private APIs (e.g. trading, order management), and WebSockets (subscriptions, WebSocket API, authentication, etc), alongside the walkthrough on [siebly.com](https://siebly.com/sdk/hyperliquid/javascript/tutorial).

**Hyperliquid exchange API reference**

- [Hyperliquid API documentation](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api)
- [Info endpoint](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/info-endpoint)
- [Exchange endpoint](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/exchange-endpoint)
- [Asset IDs](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/asset-ids)
- [WebSocket subscriptions](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/websocket/subscriptions)
- [WebSocket POST requests](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/websocket/post-requests)
- [Builder codes](https://hyperliquid.gitbook.io/hyperliquid-docs/trading/builder-codes)

Request and response types are exported from the package root. Every documented Info and Exchange operation has a corresponding `RestClient` method. Public lookup methods use `get...` names based on the information they return instead of exposing Hyperliquid's internal request type names. See the [examples](./examples) directory for REST API, WebSocket, and WebSocket API samples.

Exchange methods share one response wrapper: `ExchangeResponse` for acknowledgements, or `ExchangeResponse<T>` when the response contains data, such as `ExchangeResponse<OrderResponseData>` for orders and `ExchangeResponse<string>` for a new vault or subaccount address. For an order result, check `order.status === 'ok'` before reading `order.response.data`. Raw Exchange methods use `ExchangeResponse<unknown>` because the response depends on the submitted action. The same types apply to `RestClient` and `WebsocketAPIClient`.

## Issues & Discussion

- Issues? Check the [issues tab](https://github.com/sieblyio/hyperliquid-api/issues).
- Discuss & collaborate with other node devs? Join our [Node.js Algo Traders](https://t.me/nodetraders) engineering community on telegram.
- Follow our announcement channel for real-time updates on [X/Twitter](https://x.com/sieblyio)

<!-- template_related_projects -->

## Related Projects

Check out our JavaScript/TypeScript/Node.js SDKs & Projects:

- Visit our website: [Siebly JavaScript SDKs for Crypto Exchange APIs](https://siebly.io/)
- Visit our rich technical documentation: [Documentation for Siebly JavaScript SDKs](https://sieblyio.github.io/docs)
- Try our REST API & WebSocket SDKs published on npmjs & open-sourced on GitHub:
  - [Bybit JavaScript SDK: bybit-api](https://www.npmjs.com/package/bybit-api)
  - [Hyperliquid JavaScript SDK: @siebly/hyperliquid-api](https://www.npmjs.com/package/@siebly/hyperliquid-api)
  - [Kraken JavaScript SDK: @siebly/kraken-api](https://www.npmjs.com/package/@siebly/kraken-api)
  - [OKX JavaScript SDK: okx-api](https://www.npmjs.com/package/okx-api)
  - [Binance JavaScript SDK: binance](https://www.npmjs.com/package/binance)
  - [Gate (gate.com) JavaScript SDK: gateio-api](https://www.npmjs.com/package/gateio-api)
  - [Bitget JavaScript SDK: bitget-api](https://www.npmjs.com/package/bitget-api)
  - [Kucoin JavaScript SDK: kucoin-api](https://www.npmjs.com/package/kucoin-api)
  - [Coinbase JavaScript SDK: coinbase-api](https://www.npmjs.com/package/coinbase-api)
  - [HTX JavaScript SDK: @siebly/htx-api](https://www.npmjs.com/package/@siebly/htx-api)
- Try my misc utilities:
  - [OrderBooks Node.js: orderbooks](https://www.npmjs.com/package/orderbooks)
  - [Crypto Exchange Account State Cache: accountstate](https://www.npmjs.com/package/accountstate)
- Check out my examples:
  - [awesome-crypto-examples Node.js](https://github.com/sieblyio/awesome-crypto-examples)

<!-- template_related_projects_end -->

## REST API

Public info methods do not need credentials:

```ts
import { RestClient } from '@siebly/hyperliquid-api';

const client = new RestClient();

const mids = await client.getAllMids();
const book = await client.getOrderBook({
  coin: 'BTC',
  nSigFigs: 5,
});
const perpSummary = await client.getPerpAccountSummary({
  user: '0x1234567890123456789012345678901234567890',
});
const spotBalances = await client.getSpotBalances({
  user: '0x1234567890123456789012345678901234567890',
});

if (book) {
  console.log(book.levels[0][0]);
}
```

Use `testnet: true` for the testnet API:

```ts
const client = new RestClient({ testnet: true });
```

Signed methods accept a private key on a trusted backend:

```ts
import { RestClient } from '@siebly/hyperliquid-api';

const privateKey = process.env.HYPERLIQUID_PRIVATE_KEY;
if (!privateKey) {
  throw new Error('Set HYPERLIQUID_PRIVATE_KEY before starting.');
}

const client = new RestClient({
  privateKey,
});

const balances = await client.getBalances();
console.log('Account:', balances.user);
console.log('Spot:', balances.spot.balances);
console.log('Perpetuals:', balances.perp.assetPositions);

const order = await client.submitOrder({
  orders: [
    {
      a: 'BTC',
      b: true,
      p: '50000',
      s: '0.001',
      r: false,
      t: { limit: { tif: 'Gtc' } },
    },
  ],
});

if (order.status === 'ok') console.log(order.response.data);
```

We've added some convenient wrapper methods for common workflows:

```ts
const marketOrder = await client.submitMarketOrder({
  symbol: 'USOL/USDC',
  side: 'sell',
  size: '52.682',
  maxSlippage: 0.05,
});

const limitOrder = await client.submitLimitOrder({
  symbol: 'BTC',
  side: 'buy',
  size: '0.001',
  price: '50000',
  timeInForce: 'GTC',
});

const postOnlyOrder = await client.submitLimitOrder({
  symbol: 'BTC',
  side: 'sell',
  size: '0.001',
  price: '100000',
  postOnly: true,
});
```

`submitMarketOrder()` uses Hyperliquid's immediate-or-cancel market order mechanism. It loads the current midpoint, applies the requested maximum slippage, rounds the protection price to Hyperliquid's rules, rounds size down to the asset's supported precision, and submits an IOC order that cannot rest on the book. `maxSlippage` defaults to `0.05`, meaning 5%. Spot size is always the base asset quantity.

Both convenience methods support `clientOrderId` and `reduceOnly`. `submitMarketClose()` looks up the perpetual position, infers buy/sell from the signed size, and submits a reduce-only IOC order. Omit `size` to close the full position. `submitLimitOrder()` accepts `'GTC'`/`'Gtc'` (the default) and `'IOC'`/`'Ioc'` for immediate-or-cancel or `postOnly: true` for add-liquidity-only behavior. Use `submitOrder()` when submitting batches, TP/SL orders, or other native wire shapes.

Prices, sizes, amounts, and trigger prices are exact decimal strings. JavaScript numbers are not accepted for decimal fields.

Pass signing controls as the second argument:

```ts
await client.submitOrder(
  {
    orders: [
      {
        a: 'BTC',
        b: true,
        p: '50000',
        s: '0.001',
        r: false,
        t: { limit: { tif: 'Gtc' } },
      },
    ],
  },
  {
    expiresAfter: Date.now() + 10_000,
  },
);
```

Configure Axios once as the second constructor argument:

```ts
const client = new RestClient({ testnet: true }, { timeout: 5_000 });
```

Set `vaultAddress` on the client or per request when signing for a vault or subaccount. The SDK lowercases all EVM addresses before signing.

Account getters such as `getBalances()`, `getSpotBalances()`, `getPerpAccountSummary()`, and `getPortfolio()` can omit `user` on an authenticated client. The SDK uses `vaultAddress` or `accountAddress` when configured. Otherwise it resolves an API wallet to its master account with one `userRole` request and caches the result for that client instance. Call `getAccountAddress()` to inspect the resolved address. Public clients without an account or signer must pass `user`.

## Edge runtimes / native fetch (optional)

Axios remains the default REST transport. Opt in to the runtime's native fetch
on a client, without adding dependencies:

```ts
import { RestClient } from '@siebly/hyperliquid-api';

const client = new RestClient({ customFetchFn: fetch });
const metadata = await client.getPerpMetadata();
```

For a Cloudflare Workers service binding or an egress fetcher:

```ts
const client = new RestClient({
  customFetchFn: (url, init) => env.MY_FETCHER.fetch(url, init),
});
```

Wrappers can add runtime-specific options such as `cache: 'no-store'` or their
own abort signal. The SDK calls the fetch function detached, passes the same
request URL and JSON body, and parses JSON or plain-text responses through its
existing response/error handling. HTTP errors remain `HyperliquidApiError`;
errors thrown by your fetcher (including network and abort errors) pass through
unchanged.

Axios-only settings in the second constructor argument, including adapters,
agents, interceptors, headers, and transforms, are not applied in this mode.
The exception is `timeout` (including the SDK default), which becomes
`AbortSignal.timeout(timeout)` when supported; `timeout: 0` disables it.
Binary and multipart bodies are rejected locally; use the default axios
transport for those requests. Axios remains installed, so this option does not
remove it from the package or guarantee a smaller bundle.

`CustomFetch`, `CustomFetchRequestInit`, and `CustomFetchResponse` are exported
structural types, requiring no DOM library. WebSocket metadata reads receive
the transport through the existing REST `requestOptions` object:

```ts
import { WebsocketClient } from '@siebly/hyperliquid-api';

const ws = new WebsocketClient({ requestOptions: { customFetchFn: fetch } });
```

`WebsocketAPIClient({ customFetchFn: fetch })` forwards it to its internal REST
metadata client; its WebSocket requests continue to use WebSockets.

## Assets

Trading actions accept official identifiers, numeric asset IDs, and aliases derived from live metadata:

- `BTC`
- `@107`
- `dex:COIN`
- `#10`
- `HYPE/USDC`

The metadata cache loads on first use, lasts five minutes, and coalesces concurrent loads. It does not poll in the background.

```ts
const asset = await client.resolveAsset('HYPE/USDC');
console.log(asset.assetId, asset.canonicalName);

await client.refreshAssetMetadata();
```

The Info methods `getOrderBook`, `getCandles`, and `getFundingHistory` resolve readable pair aliases through metadata. Other Info methods and streaming subscriptions leave `coin` as-is. Use a native coin name such as `BTC`, `@107`, or `PURR/USDC` when subscribing, or call `nameToCoin('HYPE/USDC')` explicitly to resolve a readable alias first.

```ts
const book = await client.getOrderBook({ coin: 'HYPE/USDC' });
```

Spot, HIP-3, and outcome asset IDs follow Hyperliquid's current offset rules. The SDK does not add `-PERP` or `-SPOT` suffixes.

Balance responses keep Hyperliquid's token names. For example, SOL shown in the portfolio UI is currently returned as `USOL` by the API.

## Use a viem account, browser wallet or Privy/embedded wallet signer

Pass a viem local account or wallet client directly as `signer`; no adapter is needed.
viem is an optional peer dependency (`2.57.11 || >=2.57.17`) and is never loaded by the SDK.
Install it in your application yourself.
Avoid viem **2.57.12–2.57.16**, which reject Hyperliquid's `HyperliquidTransaction:*`
EIP-712 type names; use 2.57.11 or 2.57.17 and later.

For a server-side local account:

```ts
import { RestClient } from '@siebly/hyperliquid-api';
import { privateKeyToAccount } from 'viem/accounts';

const key = process.env.HYPERLIQUID_PRIVATE_KEY;
if (!key) throw new Error('Set HYPERLIQUID_PRIVATE_KEY.');
const account = privateKeyToAccount(key as `0x${string}`);
const client = new RestClient({ signer: account });
```

For a browser wallet, create the wallet client with an account:

```ts
import { RestClient } from '@siebly/hyperliquid-api';
import { createWalletClient, custom } from 'viem';
import { arbitrum } from 'viem/chains';

// window.ethereum is supplied by the user's browser wallet.
const provider = window.ethereum;
if (!provider) throw new Error('Connect a browser wallet first.');
const [address] = await provider.request({ method: 'eth_requestAccounts' });
const walletClient = createWalletClient({
  account: address,
  chain: arbitrum,
  transport: custom(provider),
});
const client = new RestClient({ signer: walletClient });
```

For a Privy-style embedded wallet (using the wallet returned by your provider):

```ts
import { RestClient } from '@siebly/hyperliquid-api';
import { createWalletClient, custom } from 'viem';
import { arbitrum } from 'viem/chains';

const provider = await embeddedWallet.getEthereumProvider();
const walletClient = createWalletClient({
  account: embeddedWallet.address as `0x${string}`,
  chain: arbitrum,
  transport: custom(provider),
});
const client = new RestClient({ signer: walletClient });
```

Wallet clients without an account fail at construction with a clear error.
Ethers wallets and custom signers using `signTypedData(domain, types, value)`
with `address` or `getAddress()` continue to work, as does `privateKey`.
The SDK selects the primary EIP-712 type for every action and normalizes viem inputs
once. The same inputs work in multisig `signers` arrays and `WebsocketAPIClient`.
Use `accountAddress` with an API wallet to identify the master account; transfers,
withdrawals, and other user-signed actions still require the account owner's signer.

See [examples/Rest/rest-viem-signer.ts](./examples/Rest/rest-viem-signer.ts) for a runnable example.

For an API wallet, pass the master account address to avoid an extra `userRole` lookup:

```ts
const apiWalletPrivateKey = process.env.HYPERLIQUID_API_WALLET_KEY;
const masterAddress = process.env.HYPERLIQUID_MASTER_ADDRESS;
if (!apiWalletPrivateKey || !masterAddress) {
  throw new Error('Set the API wallet key and master address before starting.');
}

const client = new RestClient({
  privateKey: apiWalletPrivateKey,
  accountAddress: masterAddress,
});
```

If `accountAddress` is omitted, the first account getter or builder preflight resolves the API wallet's master address from `userRole`. Concurrent requests share the same lookup.

## Nonces

The default manager shares monotonic nonces by signer address across clients in the
same module instance. Each worker thread and process has its own manager. Workers
sharing a signer must coordinate through `nonceProvider`, or use a separate API
wallet per worker. See the [exchange nonce rules](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/nonces-and-api-wallets).

The SDK awaits `nonceProvider.nextNonce(lowerCaseSignerAddress)`. Return a non-negative
safe integer; otherwise it throws `RangeError` before sending. Your allocator must
allocate atomically across callers and keep nonces within the exchange's time window.
For example, delegate allocation to your own HTTP service:

```ts
const client = new RestClient({
  signer: account,
  nonceProvider: {
    async nextNonce(signerAddress) {
      const response = await fetch(process.env.NONCE_SERVICE_URL!, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signerAddress }),
      });
      if (!response.ok) throw new Error('Nonce allocation failed');
      const { nonce } = await response.json();
      return nonce;
    },
  },
});
```

`L1ActionOptions.nonce` and `UserSignedActionOptions.nonce` override the provider for
one call; you must coordinate those values too. `invalidateNonce()` sends a signed
no-op to consume a nonce; it does not reset local allocation. A SharedArrayBuffer
manager is not included.

## WebSockets

Use `WebsocketClient` to subscribe to streaming updates. Use `WebsocketAPIClient` when you want the same promise-driven Info and Exchange methods as `RestClient`, sent over Hyperliquid's WebSocket POST protocol.

Connections open when first needed. Heartbeats, reconnection, resubscription, request correlation, and connection cleanup are handled by the SDK.

### WebSocket Subscriptions: Consuming Events

`WebsocketClient` opens connections when needed, deduplicates matching subscriptions, sends heartbeats, reconnects, and resubscribes.

```ts
import { WebsocketClient } from '@siebly/hyperliquid-api';

const ws = new WebsocketClient();
const prices: Record<string, { markPx?: string; midPx?: string | null }> = {};

// A reconnect supplies a fresh snapshot; discard stale coins from the old cache.
ws.on('reconnected', () => {
  for (const coin of Object.keys(prices)) delete prices[coin];
});
ws.on('message', (event) => {
  if (event.channel !== 'fastAssetCtxs') return;
  for (const [coin, ctx] of Object.entries(event.data)) {
    prices[coin] = { ...prices[coin], ...ctx };
  }
  console.log('BTC mark', prices.BTC?.markPx, 'mid', prices.BTC?.midPx);
});
ws.on('exception', (error) => console.error(error));
await ws.subscribe({ type: 'fastAssetCtxs' });
```

The SDK decompresses `fastAssetCtxs` into `event.data`: the first message is a
snapshot, subsequent messages contain only changed coins and fields. Merge fields
per coin; `midPx: null` means no book mid. Reconnection supplies a fresh snapshot.
Hyperliquid recommends this feed instead of its deprecated upstream `allMids`
WebSocket feed; REST `getAllMids()` remains supported.

For order books and account fills:

```ts
import { WebsocketClient } from '@siebly/hyperliquid-api';

const ws = new WebsocketClient();

ws.on('reconnected', ({ wsKey }) => {
  console.log('Reconnected:', wsKey);
});

ws.on('message', (event) => {
  if (event.channel === 'l2Book') {
    console.log(event.wsKey, event.data.coin, event.data.levels);
  } else if (event.channel === 'userFills') {
    console.log(event.wsKey, event.data.user, event.data.fills);
  }
});

ws.on('response', (event) => {
  console.log('Acknowledgement:', event.wsKey, event.channel, event.data);
});

ws.on('exception', ({ wsKey, event, data }) => {
  console.error('WebSocket exception:', wsKey, event ?? data);
});

const book = {
  type: 'l2Book',
  coin: 'BTC',
  nSigFigs: 5,
  fast: true,
} as const;

const fills = {
  type: 'userFills',
  user: '0x1234567890123456789012345678901234567890',
} as const;

await ws.subscribe([book, fills]);

// When these feeds are no longer needed:
await ws.unsubscribe([book, fills]);
ws.closeAll();
```

`subscribe()` and `unsubscribe()` manage topics independently of listeners and accept one topic or an array. Identical topics are merged; one unsubscribe removes the topic for all callers. `getActiveTopics(wsKey?)` returns a copy of cached topics (all connections when omitted). Reference counting is not provided for manual subscriptions; streams created with `stream()` and `mergeStreams()` share subscriptions as described in the next section. A rejected first subscribe leaves its topics cached for automatic retries.

`l2Book` messages do not identify `nSigFigs` or `mantissa`; use separate clients for different groupings of one coin. `fast: true` sends 5 levels per side, compared with the default 20. Subscribe with `type: 'activeAssetCtx'` for both perps and spot, but listen for `channel: 'activeSpotAssetCtx'` for spot. There is no `activeSpotAssetCtx` subscription type.

The subscribe promise resolves after the socket opens and the request is sent; server acknowledgements emit through `response`. Incoming data emits once per wire message through `message`, preserving the upstream envelope and adding `wsKey`.

`fastAssetCtxs` payloads are decompressed inside the event's `data` field. User streams whose server events omit the user address use separate connections with a `user:<address>` key. Other streams share `public`.

Coin identifiers such as `BTC`, `@107`, `PURR/USDC`, and `xyz:NVDA` pass through without REST API metadata requests. Resolve a readable alias explicitly when needed:

```ts
const coin = await ws.nameToCoin('HYPE/USDC');
await ws.subscribe({ type: 'trades', coin });
```

`connectionTimeout` bounds connection attempts and defaults to 10,000 ms. Pings run every 10,000 ms with a 1,000 ms pong deadline. Set `pingInterval: 0` to disable pings or `pongTimeout: 0` to disable that deadline. Reconnect delays start at 500 ms and double up to 10,000 ms; configure `reconnectTimeout` and `maxReconnectTimeout` to change them, or set `autoReconnect: false` to disable recovery. Timeouts must be finite and positive; ping and reconnect controls also accept zero. Use `off()` or `removeAllListeners()` to remove listeners, and `close()` or `closeAll()` to close connections and clear their cached topics.

Closing immediately rejects pending requests and clears timers. For an active socket, the `close` event confirms that the connection has actually closed. After an unexpected disconnect, reconnection restores subscriptions, but interrupted WS API requests are rejected rather than replayed.

The previous callback form of `subscribe(topic, callback)` and its returned subscription handles have been removed. Register a `message` listener and pass the original topic to `unsubscribe()` when migrating existing consumers.

### WebSocket Streams with Async Iterators

Use `ws.stream()` to read filtered, typed WebSocket data with `for await`.
The stream subscribes when iteration starts and unsubscribes when the loop ends.

```ts
import { WebsocketClient } from '@siebly/hyperliquid-api';

const ws = new WebsocketClient();

try {
  const books = ws.stream(
    { type: 'l2Book', coin: 'BTC' },
    {
      maxMessages: 10,
      maxBufferSize: 5,
      overflow: 'drop-oldest',
    },
  );
  for await (const book of books) {
    console.log(book.coin, book.levels[0][0], book.levels[1][0]);
  }

  const trades = ws.stream(
    { type: 'trades', coin: 'HYPE/USDC' },
    { resolveAliases: true, signal: AbortSignal.timeout(10_000) },
  );
  for await (const batch of trades) {
    for (const trade of batch) console.log(trade.coin, trade.px, trade.sz);
  }
} finally {
  ws.closeAll();
}
```

Combine several subscriptions with `ws.mergeStreams()`. It yields the original
message envelope, including `channel` and `data`, so TypeScript can narrow
each message by its channel. See
[ws-streams.ts](./examples/Websocket/ws-streams.ts) for a runnable example that
combines BTC order books, HYPE/USDC Spot trades and ETH candles. The same methods
support HIP-3 markets (for example, `xyz:NVDA`) and account subscriptions.

- `maxMessages` ends the stream after the specified number of messages.
- `signal` accepts an `AbortSignal`. Aborting ends iteration normally and discards unread messages.
- `resolveAliases: true` converts readable market names with `nameToCoin()`.
- Each stream buffers up to 1,000 unread messages by default. Set `maxBufferSize` to change this limit. By default, a full buffer ends the stream with an error. Set `overflow` to `'drop-oldest'` or `'drop-newest'` to discard messages instead; `stream.droppedCount` counts discarded messages. Dropping is suitable for snapshots such as `l2Book`, but can lose trades or incremental updates.
- Streams share identical subscriptions. The last stream to finish unsubscribes, unless `subscribe()` also registered that topic. Calling `unsubscribe()` removes the topic and ends every stream that uses it.
- Ending a stream leaves the connection open. Streams continue after automatic reconnection. Closing the client ends its streams normally; a disconnection with `autoReconnect: false` ends the stream with an error after any buffered messages are read.
- Incremental `l2` updates do not always identify their market, so an `l2` stream can receive updates for other markets on the same connection. Use separate clients for independent `l2` subscriptions.

For more on the Hyperliquid WebSocket API, see the
[WebSocket documentation](https://docs.siebly.com/hyperliquid/guides/websockets.html)
and the [Hyperliquid SDK overview](https://docs.siebly.com/hyperliquid/).

### WebSocket API - Sending Commands via WebSockets

`WebsocketAPIClient` has the same info and exchange methods as `RestClient`, but sends requests over Hyperliquid's correlated WebSocket POST protocol.

```ts
import { WebsocketAPIClient } from '@siebly/hyperliquid-api';

const client = new WebsocketAPIClient();
const mids = await client.getAllMids();
client.close();
```

Use `client.getWSClient()` to access the underlying `WebsocketClient`, including lifecycle events and raw `sendWSAPIRequest()` calls. Use `WebsocketClient` directly for subscribe and consume workflows.

WS API replies also emit events: successful replies use `response`, and exchange rejections use `exception` while rejecting the corresponding promise. Both preserve the exchange's reply and include `wsKey`.

## Logging

### Customise Logging

Pass a custom logger as the second `WebsocketClient` or `WebsocketAPIClient` constructor argument. The logger must provide `trace`, `info`, and `error` methods. `DefaultLogger` keeps trace output disabled unless you override it.

Connection, reconnection, closure, and heartbeat timeouts log at `info` level. Enable `trace` to see pings, pongs, subscriptions, messages, and WS API requests and responses. Logs include the `hyperliquid-ws` category and the connection's `wsKey` where applicable.

Parsing, decompression, transport, and listener failures log at `error` level. Rejected WS API requests include their request ID and reason in `trace` output, including those interrupted by a disconnect or intentional close. Late replies to already-settled requests also log at `trace`, not `error`.

```ts
import { DefaultLogger, WebsocketClient } from '@siebly/hyperliquid-api';

const customLogger = {
  ...DefaultLogger,
  trace: (...params: unknown[]) => console.debug('trace', ...params),
  info: (...params: unknown[]) => console.info('info', ...params),
  error: (...params: unknown[]) => console.error('error', ...params),
};

const ws = new WebsocketClient({}, customLogger);
```

### Debug HTTP Requests

REST API requests are quiet by default. Axios-compatible network options can be passed once as the second `RestClient` constructor argument. One option is to route requests through a local debugging proxy. Avoid logging signed `/exchange` request bodies or private keys.

```ts
import { RestClient } from '@siebly/hyperliquid-api';

const client = new RestClient(
  { testnet: true },
  {
    proxy: {
      host: '127.0.0.1',
      port: 8080,
      protocol: 'http',
    },
  },
);
```

## Raw Methods

Typed methods are preferred. Raw methods keep new Hyperliquid operations usable before the SDK adds a dedicated wrapper:

```ts
const result = await client.submitRawInfoRequest({
  type: 'someNewInfoRequest',
});

await client.submitRawL1Action({
  type: 'someNewL1Action',
  field: 'value',
});
```

User-signed raw actions also need their EIP-712 definition:

```ts
await client.submitRawUserSignedAction(
  {
    type: 'someNewUserSignedAction',
    nonce: 0,
  },
  {
    primaryType: 'HyperliquidTransaction:SomeNewAction',
    payloadTypes: [
      { name: 'hyperliquidChain', type: 'string' },
      { name: 'nonce', type: 'uint64' },
    ],
  },
);
```

Raw order actions follow the same approval check as typed orders. A caller-provided builder is removed, and the fixed package builder is included only after its approval has been confirmed. Raw methods do not bypass signing, address normalization, nonce handling, or partner attribution.

## Browser/Frontend Usage

The npm package includes ES module and CommonJS builds. You do not need to build a standalone Webpack bundle to use the SDK in a frontend project. Choose the setup for your application below.

### Vite and React

Use the [Vite guide](https://docs.siebly.com/hyperliquid/environments/vite.html) or [React guide](https://docs.siebly.com/hyperliquid/environments/react.html) for a complete public market-data project that imports `@siebly/hyperliquid-api` from npm.

The Vite example uses the package's browser entry points without extra bundler aliases or polyfills. These browser examples use public Hyperliquid REST data and WebSocket subscriptions. Keep raw private keys and API credentials server-side. Browser applications can sign through the connected wallet client shown above.

Browser REST requests also depend on Hyperliquid's CORS policy. If a request is blocked, call the SDK through your application's server route instead. A development proxy does not solve CORS for a deployed application.

### Next.js and server-side requests

The [Next.js guide](https://docs.siebly.com/hyperliquid/environments/next.html) runs the SDK in a Node.js Route Handler and returns the result to the frontend. Use this pattern when requests need credentials or cannot be made directly from the browser.

### React Native and Expo

Follow the [Expo guide](https://docs.siebly.com/hyperliquid/environments/expo.html) for a public REST and WebSocket market-data example using the package's normal imports. The guide does not require custom Metro configuration or additional polyfills. Browser bundler configuration is not interchangeable with Metro configuration. Keep authenticated operations on your server.

### Standalone Webpack bundle

This repository does not include a standalone Webpack configuration or a bundle packaging script. Use the npm imports in the framework guides above, or configure your application's bundler if you need a standalone UMD bundle. From a checkout of this repository, `npm ci` followed by `npm run build` produces the ES module and CommonJS builds in `dist/mjs` and `dist/cjs`.

## Use with LLMs & AI

Use [llms.txt](./llms.txt) for packaged SDK context, the [endpoint map](./docs/endpointFunctionList.md) to find methods, and the [JavaScript quickstart](./docs/HYPERLIQUID_SDK_QUICKSTART_GUIDE.md) for complete workflows. The README, examples, and exported TypeScript types are also available as package context.

---

## Referral & Builder Codes, 4% fee discount

Accounts without an existing referrer currently receive a 4% referral fee discount when `SIEBLY` is set while using this HyperLiquid JavaScript SDK. The referral also supports ongoing SDK maintenance. On the first order, cancellation, or modification from a client instance, the SDK passively attempts to set the `SIEBLY` referral code. It does not query the existing referral first, delay the triggering request, or retry repeatedly. If the account already has a referrer or the request fails, trading continues normally.

Referral rules are controlled by Hyperliquid; see the [referral terms](https://hyperliquid.gitbook.io/hyperliquid-docs/referrals) before trading. Orders include the fixed Siebly builder code only after the SDK confirms that the account's main wallet has approved it. If an approval check fails, the order continues without the builder code and the SDK emits a warning. When a main-wallet private key is configured and approval is missing, the SDK attempts approval in the background. API and agent wallets cannot grant builder approval themselves.

Please consider approving our HyperLiquid builder address to further support our work. This approval must be signed by your Hyperliquid main wallet, not an API or agent wallet. Create a RestClient using your main-wallet private key or signer, then call `approveBuilderFee()` once. For example:

```typescript
import { RestClient } from '@siebly/hyperliquid-api';

const masterClient = new RestClient({
  signer: mainWalletSigner,
});

await masterClient.approveBuilderFee();
```

The approval remains valid until it is changed or revoked, so it should not be called during every startup. The configured approval limit is 0.1%. See Hyperliquid's [builder-code documentation](https://hyperliquid.gitbook.io/hyperliquid-docs/trading/builder-codes) and [exchange endpoint documentation](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/exchange-endpoint) for the upstream rules.

---

<!-- template_contributions -->

### Contributions & Thanks

Have my projects helped you? Share the love, there are many ways you can show your thanks:

- Star & share my projects.
- Are my projects useful? Sponsor me on Github and support my effort to maintain & improve them: https://github.com/sponsors/tiagosiebler
- Have an interesting project? Get in touch & invite me to it.
- Or buy me all the coffee:
  - ETH(ERC20): `0xA3Bda8BecaB4DCdA539Dc16F9C54a592553Be06C` <!-- metamask -->
- Sign up with my referral links:
  - OKX (receive a 20% fee discount!): https://www.okx.com/join/42013004
  - Binance (receive a 20% fee discount!): https://accounts.binance.com/register?ref=OKFFGIJJ
  - HyperLiquid (receive a 4% fee discount!): https://app.hyperliquid.xyz/join/SIEBLY
  - Gate: https://www.gate.io/signup/NODESDKS?ref_type=103
  - Kucoin (receive a 10% fee discount!): https://www.kucoin.com/r/broker/SIEBLYSDK <!--  OR https://www.kucoin.com/r/rf/CXEEUWJ3 -->

<!---
old ones:
  - BTC: `1C6GWZL1XW3jrjpPTS863XtZiXL1aTK7Jk`
  - BTC(SegWit): `bc1ql64wr9z3khp2gy7dqlmqw7cp6h0lcusz0zjtls`
  - ETH(ERC20): `0xe0bbbc805e0e83341fadc210d6202f4022e50992`
  - USDT(TRC20): `TA18VUywcNEM9ahh3TTWF3sFpt9rkLnnQa
  - gate: https://www.gate.io/signup/AVNNU1WK?ref_type=103

-->
<!-- template_contributions_end -->

### Contributions & Pull Requests

Contributions are encouraged, I will review any incoming pull requests. See the [issues tab](https://github.com/sieblyio/hyperliquid-api/issues) for todo items.

## Licence

This project is released under the [MIT licence](./LICENSE.md).

<!-- template_star_history -->

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=sieblyio/bybit-api,sieblyio/okx-api,sieblyio/binance,sieblyio/bitget-api,sieblyio/bitmart-api,sieblyio/gateio-api,sieblyio/kucoin-api,sieblyio/coinbase-api,sieblyio/orderbooks,sieblyio/accountstate,sieblyio/awesome-crypto-examples&type=Date)](https://star-history.com/#sieblyio/bybit-api&sieblyio/okx-api&sieblyio/binance&sieblyio/bitget-api&sieblyio/bitmart-api&sieblyio/gateio-api&sieblyio/kucoin-api&sieblyio/coinbase-api&sieblyio/orderbooks&sieblyio/accountstate&sieblyio/awesome-crypto-examples&Date)
<!-- template_star_history_end -->
