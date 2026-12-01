import { Android, iOS, type HybridObject } from "nitro-core";

export * from "#nitro/Crypto";

export type DigestAlgorithm = "md5" | "sha1" | "sha256" | "sha384" | "sha512";

// Bytes cross the bridge as hex: every input here is a few hundred bytes at most.
@iOS({ language: "swift", implementation: { className: "HybridCrypto" } })
@Android({ language: "kotlin", implementation: { className: "HybridCrypto" } })
export declare class Crypto extends HybridObject {
  public constructor();
  randomUUID(): string;
  /** Cryptographically secure random bytes, hex encoded. */
  randomBytesHex(byteCount: number): string;
  digestHex(algorithm: DigestAlgorithm, dataHex: string): string;
  /** A new P-256 key: the 32-byte private scalar followed by the 65-byte uncompressed public point. */
  generateP256KeyHex(): Promise<string>;
  p256KeyMatches(privateKeyHex: string, publicKeyHex: string): Promise<boolean>;
  /** ES256 over the input, as the raw 64-byte `r‖s` pair JWS uses. */
  signP256Hex(privateKeyHex: string, inputHex: string): Promise<string>;
}
