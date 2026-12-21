import type { AxiosRequestConfig } from 'axios';

export type HyperliquidNetwork = 'mainnet' | 'testnet';
export type HyperliquidChain = 'Mainnet' | 'Testnet';

export type JsonPrimitive = boolean | number | string | null;
export type JsonValue =
  JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = Record<string, unknown>;

export interface Signature {
  r: string;
  s: string;
  v: number;
}

export interface TypedDataField {
  name: string;
  type: string;
}

export interface TypedDataDomain {
  chainId: bigint | number | string;
  name: string;
  verifyingContract: string;
  version: string;
}

export type TypedDataTypes = Record<string, TypedDataField[]>;

/**
 * Portable signer contract used by the SDK.
 *
 * ethers Wallet and most browser wallet adapters already satisfy this shape.
 */
export interface HyperliquidSigner {
  address?: string;
  getAddress?: () => Promise<string> | string;
  signTypedData: (
    domain: TypedDataDomain,
    types: TypedDataTypes,
    value: Record<string, unknown>,
  ) => Promise<string>;
}

/** Structural viem input; no viem installation is needed to use the SDK. */
export interface ViemSignTypedDataParameters {
  domain: {
    chainId: number;
    name: string;
    verifyingContract: `0x${string}`;
    version: string;
  };
  types: TypedDataTypes;
  primaryType: string;
  message: Record<string, unknown>;
}

export interface ViemLocalAccountLike {
  type: 'local';
  address: `0x${string}`;
  signTypedData(params: ViemSignTypedDataParameters): Promise<`0x${string}`>;
}

export interface ViemWalletClientLike {
  /** viem publishes this as string; runtime detection requires 'walletClient'. */
  type: string;
  account?: { address: `0x${string}` } | undefined;
  signTypedData(
    params: ViemSignTypedDataParameters & {
      // Opaque viem Account: forward the original client.account without recreating it.
      // Its local/smart account variants require methods outside this SDK's contract.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      account: any;
    },
  ): Promise<`0x${string}`>;
}

export type HyperliquidSignerInput =
  HyperliquidSigner | ViemLocalAccountLike | ViemWalletClientLike;

/**
 * Awaited with a lower-case signer address; must return a non-negative safe integer.
 * Invalid results throw RangeError before sending. Coordinate unique values across workers.
 */
export interface NonceProvider {
  nextNonce(signerAddress: string): Promise<number> | number;
}

export type RestClientNetworkOptions = Omit<
  AxiosRequestConfig,
  'baseURL' | 'data' | 'method' | 'url'
>;

export interface RequestOptions {
  signal?: AbortSignal;
  timeout?: number;
}

export interface CustomFetchRequestInit {
  method: string;
  headers: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
}

export interface CustomFetchResponse {
  status: number;
  statusText: string;
  headers: { forEach(callback: (value: string, key: string) => void): void };
  text(): Promise<string>;
}

export type CustomFetch = (
  url: string,
  init: CustomFetchRequestInit,
) => Promise<CustomFetchResponse>;

export interface RestClientOptions {
  accountAddress?: string;
  assetCacheTtlMs?: number;
  baseUrl?: string;
  keepAlive?: boolean;
  keepAliveMsecs?: number;
  /** Coordinate across threads/processes; the default manager is local to this module instance. */
  nonceProvider?: NonceProvider;
  privateKey?: string;
  signer?: HyperliquidSignerInput;
  testnet?: boolean;
  vaultAddress?: string;
  /**
   * Set customFetchFn to use native fetch or a fetch-compatible wrapper instead of axios
   * (e.g. a Workers fetcher adding an AbortSignal or cache: 'no-store'). Default: axios.
   * Axios-only settings (networkOptions, adapters, agents, interceptors) are ignored,
   * except timeout, which uses AbortSignal.timeout() when available.
   */
  customFetchFn?: (
    url: string,
    init: CustomFetchRequestInit,
  ) => Promise<CustomFetchResponse>;
}

export interface ExchangeRequestEnvelope<Action = JsonObject> {
  action: Action;
  expiresAfter: number | null;
  nonce: number;
  signature: Signature;
  vaultAddress: string | null;
}

export interface BuilderCode {
  b: string;
  f: number;
}

export interface UserSignedActionDefinition {
  payloadTypes: TypedDataField[];
  primaryType: string;
}

export interface UserSignedActionInput {
  [key: string]: unknown;
  type: string;
}

export interface UserSignedActionOptions {
  nonce?: number;
  payloadMultiSigUser?: string;
  outerSigner?: string;
}

export interface L1ActionOptions {
  expiresAfter?: number;
  nonce?: number;
  vaultAddress?: string | null;
}
