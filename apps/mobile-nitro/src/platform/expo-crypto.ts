import { crypto, fromHex, toHex } from "./host";

export enum CryptoDigestAlgorithm {
  MD5 = "MD5",
  SHA1 = "SHA-1",
  SHA256 = "SHA-256",
  SHA384 = "SHA-384",
  SHA512 = "SHA-512",
}

const algorithms = {
  [CryptoDigestAlgorithm.MD5]: "md5",
  [CryptoDigestAlgorithm.SHA1]: "sha1",
  [CryptoDigestAlgorithm.SHA256]: "sha256",
  [CryptoDigestAlgorithm.SHA384]: "sha384",
  [CryptoDigestAlgorithm.SHA512]: "sha512",
} as const;

export const randomUUID = (): string => crypto.randomUUID();

export const getRandomBytes = (byteCount: number): Uint8Array =>
  fromHex(crypto.randomBytesHex(byteCount));

export async function digest(
  algorithm: CryptoDigestAlgorithm,
  data: Uint8Array,
): Promise<ArrayBuffer> {
  return fromHex(crypto.digestHex(algorithms[algorithm], toHex(data))).slice().buffer;
}

export async function digestStringAsync(
  algorithm: CryptoDigestAlgorithm,
  data: string,
): Promise<string> {
  return crypto.digestHex(algorithms[algorithm], toHex(new TextEncoder().encode(data)));
}
