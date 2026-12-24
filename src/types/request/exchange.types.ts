import type {
  AssetIdentifier,
  CancelByCloidWireInput,
  CancelWireInput,
  Grouping,
  ModifyWireInput,
  OrderWireInput,
} from '../../lib/action-factory.js';
import type {
  HyperliquidSignerInput,
  JsonObject,
  L1ActionOptions,
  UserSignedActionOptions,
} from '../shared.types.js';

export type L1RequestOptions = L1ActionOptions;
export type UserSignedRequestOptions = UserSignedActionOptions;
export type RawL1RequestOptions = L1ActionOptions;
export type RawUserSignedRequestOptions = UserSignedActionOptions;

export interface MultiSigL1RequestOptions extends RawL1RequestOptions {
  multiSigUser: string;
  signers: readonly [HyperliquidSignerInput, ...HyperliquidSignerInput[]];
}

export interface MultiSigUserSignedRequestOptions extends RawUserSignedRequestOptions {
  multiSigUser: string;
  signers: readonly [HyperliquidSignerInput, ...HyperliquidSignerInput[]];
}

export interface SubmitOrderRequest {
  grouping?: Grouping;
  orders: OrderWireInput[];
}

export type OrderSide = 'buy' | 'sell';

export interface SubmitMarketOrderRequest {
  /** 0x followed by 32 hex characters (128 bits). */
  clientOrderId?: string;
  maxSlippage?: number;
  price?: string;
  reduceOnly?: boolean;
  side: OrderSide;
  size: string;
  symbol: AssetIdentifier;
}

export interface SubmitMarketCloseRequest {
  /** 0x followed by 32 hex characters (128 bits). */
  clientOrderId?: string;
  maxSlippage?: number;
  price?: string;
  size?: string;
  symbol: AssetIdentifier;
}

export interface SubmitLimitOrderRequest {
  /** 0x followed by 32 hex characters (128 bits). */
  clientOrderId?: string;
  postOnly?: boolean;
  price: string;
  reduceOnly?: boolean;
  side: OrderSide;
  size: string;
  symbol: AssetIdentifier;
  timeInForce?: 'GTC' | 'IOC' | 'Gtc' | 'Ioc';
}

export interface ModifyOrderRequest extends ModifyWireInput {
  alwaysPlace?: true;
}

export interface ModifyOrdersRequest {
  alwaysPlace?: true;
  modifies: ModifyWireInput[];
}

export interface CancelOrdersRequest {
  cancels: CancelWireInput[];
  fastCancel?: true;
}

export interface CancelOrdersByClientOrderIdRequest {
  cancels: CancelByCloidWireInput[];
  fastCancel?: true;
}

export interface UpdateLeverageRequest {
  asset: AssetIdentifier;
  isCross: boolean;
  leverage: number;
}

export interface UpdateIsolatedMarginRequest {
  asset: AssetIdentifier;
  isBuy: boolean;
  ntli: number;
}

export interface SetIsolatedMarginLeverageRequest {
  asset: AssetIdentifier;
  leverage: string;
}

export interface SubmitTwapOrderRequest {
  a: AssetIdentifier;
  b: boolean;
  m: number;
  r: boolean;
  s: string;
  t: boolean;
}

export interface CancelTwapOrderRequest {
  a: AssetIdentifier;
  t: number;
}

export interface SubmitTrailingStopRequest {
  activationPx: string | null;
  /** Numeric perpetual asset ID. */
  asset: number;
  isBuy: boolean;
  reduceOnly: boolean;
  /** Percent string such as "1.234%", or a price distance. */
  retracement: { pct: string } | { px: string };
  sz: string;
}

export interface TransferUsdToOrFromSubAccountRequest {
  isDeposit: boolean;
  subAccountUser: string;
  /** Integer micro-USDC: 1 USDC = 1_000_000. */
  usd: number;
}

export interface TransferSpotToOrFromSubAccountRequest {
  amount: string;
  isDeposit: boolean;
  subAccountUser: string;
  token: string;
}

export interface TransferVaultFundsRequest {
  isDeposit: boolean;
  usd: number;
  vaultAddress: string;
}

export interface SendAssetRequest {
  amount: string;
  destination: string;
  destinationDex: string;
  fromSubAccount?: string;
  sourceDex: string;
  token: string;
}

export type SendAssetFromApiWalletRequest = SendAssetRequest;

export interface SendUsdRequest {
  amount: string;
  destination: string;
}

export interface SendSpotAssetRequest extends SendUsdRequest {
  token: string;
}

export type WithdrawUsdRequest = SendUsdRequest;

export interface TransferUsdBetweenSpotAndPerpRequest {
  amount: string;
  toPerp: boolean;
}

export interface SendToEvmWithDataRequest {
  addressEncoding: 'base58' | 'hex';
  amount: string;
  data: string;
  destinationChainId: number;
  destinationRecipient: string;
  gasLimit: number;
  sourceDex: string;
  token: string;
}

export interface ApproveApiWalletRequest {
  agentAddress: string;
  agentName?: string | null;
}

export interface ConvertToMultiSigUserRequest {
  signers: {
    authorizedUsers: string[];
    threshold: number;
  } | null;
}

export interface DelegateOrUndelegateStakeRequest {
  isUndelegate: boolean;
  validator: string;
  wei: number;
}

export interface LinkStakingAccountRequest {
  isFinalize: boolean;
  user: string;
}

export interface UserToggleRequest {
  enabled: boolean;
  user: string;
}

export interface SetUserAbstractionRequest {
  abstraction: 'disabled' | 'portfolioMargin' | 'unifiedAccount';
  user: string;
}

type PerpDeployOptions = {
  /** Sorted by asset. Use 'm' for impact mid or 's' for impact spread. */
  setFundingPremiumFormulas: Array<[asset: string, formula: 'm' | 's']>;
  setFeeTrialsDisabled: { dex: string; disabled: boolean };
  /** Sorted by asset. A null bound restores the default. */
  setExternalPerpPxBounds: Array<[asset: string, bound: string | null]>;
};

type PerpDeployOption = keyof PerpDeployOptions;

/** Strict typing for the supported HIP-3 deployer options. */
export type TypedDeployPerpRequest = Omit<JsonObject, 'type'> &
  {
    [Option in PerpDeployOption]: Pick<PerpDeployOptions, Option> &
      Partial<Record<Exclude<PerpDeployOption, Option>, never>>;
  }[PerpDeployOption];

/** Keep accepting raw deployer payloads for backwards compatibility. */
export type DeployPerpRequest =
  TypedDeployPerpRequest | Omit<JsonObject, 'type'>;
export type DeploySpotRequest = Omit<JsonObject, 'type'>;
export type SubmitUserOutcomeRequest =
  | { splitOutcome: { outcome: number; amount: string } }
  | { mergeOutcome: { outcome: number; amount: string | null } }
  | { mergeQuestion: { question: number; amount: string | null } }
  | { negateOutcome: { question: number; outcome: number; amount: string } };
