import { crypto, fromHex, toHex } from "./host";

// Native modules shared code requires unconditionally; everything else reads as missing.
const required: Record<string, object> = {
  T3NativeControls: {
    generateDpopKey: async () => fromHex(await crypto.generateP256KeyHex()),
    dpopKeyMatches: (privateKey: Uint8Array, publicKey: Uint8Array) =>
      crypto.p256KeyMatches(toHex(privateKey), toHex(publicKey)),
    signDpop: async (privateKey: Uint8Array, signingInput: Uint8Array) =>
      fromHex(await crypto.signP256Hex(toHex(privateKey), toHex(signingInput))),
  },
};

export function requireOptionalNativeModule<T>(_name: string): T | null {
  return null;
}

export function requireNativeModule<T>(name: string): T {
  const module = required[name];
  if (module === undefined)
    throw new Error(`NitroUI has no stand-in for the Expo native module ${name}.`);
  return module as T;
}
