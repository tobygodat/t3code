import { Android, iOS, type HybridObject } from "nitro-core";

export * from "#nitro/Device";

export type AppStateStatus = "active" | "inactive" | "background";
export type NetworkType = "none" | "wifi" | "cellular" | "ethernet" | "other" | "unknown";

export interface NetworkState {
  isConnected: boolean;
  type: NetworkType;
}

export interface ListenerSubscription {
  /** Removes this listener. Safe to call more than once. */
  remove: () => void;
}

/** Device and app facts, app foreground state, and network reachability. */
@iOS({ language: "swift", implementation: { className: "HybridDevice" } })
@Android({ language: "kotlin", implementation: { className: "HybridDevice" } })
export declare class Device extends HybridObject {
  public constructor();
  readonly modelName: string;
  readonly osVersion: string;
  readonly isTablet: boolean;
  readonly appVersion: string;
  readonly buildNumber: string;
  /** BCP 47 tags in the user's preference order. */
  readonly preferredLocales: string[];
  getAppState(): AppStateStatus;
  addOnAppStateChangedListener(listener: (state: AppStateStatus) => void): ListenerSubscription;
  getNetworkState(): NetworkState;
  addOnNetworkStateChangedListener(listener: (state: NetworkState) => void): ListenerSubscription;
}
