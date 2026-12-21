import { createWalletClient, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

import { RestClient } from '../../src/index.js';

// or
// import { RestClient } from '@siebly/hyperliquid-api';

/**
 * Use a viem account as the signer instead of passing a private key.
 *
 * Wallet services such as Privy, Turnkey, Dynamic and Openfort can give you a
 * viem account for an embedded or server wallet. Pass that account as
 * `signer` in the same way. The key never has to reach this code.
 *
 * viem is not installed with this SDK. Add it to your own project:
 * npm install viem
 *
 * Unix:
 * HYPERLIQUID_PRIVATE_KEY='0xabc' npx tsx examples/Rest/rest-viem-signer.ts
 *
 * If the key is an API/agent wallet, also pass the master account:
 * HYPERLIQUID_ACCOUNT_ADDRESS='0x...'
 */
const privateKey = process.env.HYPERLIQUID_PRIVATE_KEY;
if (!privateKey) {
  throw new Error(
    "Missing HYPERLIQUID_PRIVATE_KEY. Unix example: HYPERLIQUID_PRIVATE_KEY='0xabc' npx tsx examples/Rest/rest-viem-signer.ts",
  );
}

// Any viem LocalAccount works here, including one from a wallet service.
const account = privateKeyToAccount(privateKey as `0x${string}`);

const client = new RestClient({
  signer: account,
  // Optional: if this is an API/agent wallet, pass the master/sub account:
  // accountAddress: process.env.HYPERLIQUID_ACCOUNT_ADDRESS,
  // testnet: true,
});

// A viem WalletClient created with an account can be passed as the signer too.
const walletClient = createWalletClient({
  account,
  transport: http(),
});
const walletClientRestClient = new RestClient({ signer: walletClient });

async function main() {
  try {
    console.log('signer address:', account.address);
    console.log('account address:', await client.getAccountAddress());

    const openOrders = await client.getOpenOrders();
    console.log('open orders:', openOrders);

    // Signed actions such as orders, cancels, transfers and withdrawals all
    // go through the viem signer. This cancel is signed by the WalletClient
    // and changes nothing unless you have an order with this client order id.
    const cancelResult =
      await walletClientRestClient.cancelOrdersByClientOrderId({
        cancels: [
          {
            asset: 'BTC',
            cloid: '0x00000000000000000000000000000001',
          },
        ],
      });
    console.log('cancel by cloid:', JSON.stringify(cancelResult, null, 2));
  } catch (e) {
    console.error('request failed:', e);
  }
}

main();
