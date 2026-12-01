import { secureStore } from "./host";

// Items are always this-device-only and readable while unlocked; the options only document that.
export const WHEN_UNLOCKED_THIS_DEVICE_ONLY = "WHEN_UNLOCKED_THIS_DEVICE_ONLY";

export interface SecureStoreOptions {
  readonly keychainAccessible?: typeof WHEN_UNLOCKED_THIS_DEVICE_ONLY;
}

export const getItem = (key: string, _options?: SecureStoreOptions): string | null =>
  secureStore.getItem(key) ?? null;
export const setItem = (key: string, value: string, _options?: SecureStoreOptions): void =>
  secureStore.setItem(key, value);
export const getItemAsync = async (
  key: string,
  options?: SecureStoreOptions,
): Promise<string | null> => getItem(key, options);
export const setItemAsync = async (
  key: string,
  value: string,
  options?: SecureStoreOptions,
): Promise<void> => setItem(key, value, options);
export const deleteItemAsync = async (key: string, _options?: SecureStoreOptions): Promise<void> =>
  secureStore.deleteItem(key);
