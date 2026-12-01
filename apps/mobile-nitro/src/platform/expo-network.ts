import type { NetworkState as NativeNetworkState } from "app-device";
import { device } from "./host";

export enum NetworkStateType {
  NONE = "NONE",
  UNKNOWN = "UNKNOWN",
  CELLULAR = "CELLULAR",
  WIFI = "WIFI",
  ETHERNET = "ETHERNET",
  OTHER = "OTHER",
}

export interface NetworkState {
  readonly type?: NetworkStateType;
  readonly isConnected?: boolean;
  readonly isInternetReachable?: boolean;
}

const types = {
  none: NetworkStateType.NONE,
  unknown: NetworkStateType.UNKNOWN,
  cellular: NetworkStateType.CELLULAR,
  wifi: NetworkStateType.WIFI,
  ethernet: NetworkStateType.ETHERNET,
  other: NetworkStateType.OTHER,
} as const;

const toNetworkState = (state: NativeNetworkState): NetworkState => ({
  type: types[state.type],
  isConnected: state.isConnected,
  isInternetReachable: state.isConnected,
});

export const getNetworkStateAsync = async (): Promise<NetworkState> =>
  toNetworkState(device.getNetworkState());

export function addNetworkStateListener(listener: (state: NetworkState) => void): {
  remove(): void;
} {
  return device.addOnNetworkStateChangedListener((state) => listener(toNetworkState(state)));
}
