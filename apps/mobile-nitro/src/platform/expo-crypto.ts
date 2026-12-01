import { Crypto } from "app-crypto";

const crypto = new Crypto();

export const randomUUID = (): string => crypto.randomUUID();

export function getRandomBytes(byteCount: number): Uint8Array {
  const hex = crypto.randomBytesHex(byteCount);
  const bytes = new Uint8Array(byteCount);
  for (let index = 0; index < byteCount; index++)
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  return bytes;
}
