import { Android, iOS, type HybridObject } from "nitro-core";

export * from "#nitro/Crypto";

@iOS({ language: "swift", implementation: { className: "HybridCrypto" } })
@Android({ language: "kotlin", implementation: { className: "HybridCrypto" } })
export declare class Crypto extends HybridObject {
  public constructor();
  randomUUID(): string;
  /** Cryptographically secure random bytes, hex encoded. */
  randomBytesHex(byteCount: number): string;
}
