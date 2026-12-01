import { Android, iOS, type HybridObject } from "nitro-core";

export * from "#nitro/SecureStore";

/** Small secrets kept in the iOS Keychain or encrypted with an Android Keystore key, readable only on this device. */
@iOS({ language: "swift", implementation: { className: "HybridSecureStore" } })
@Android({ language: "kotlin", implementation: { className: "HybridSecureStore" } })
export declare class SecureStore extends HybridObject {
  public constructor();
  getItem(key: string): string | undefined;
  setItem(key: string, value: string): void;
  deleteItem(key: string): void;
}
