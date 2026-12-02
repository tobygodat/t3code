import { Crypto } from "app-crypto";
import { Device } from "app-device";
import { Dialog } from "app-dialog";
import { SecureStore } from "app-securestore";
import * as Hex from "effect/encoding/Hex";
import * as Result from "effect/Result";

// One native object each: they own listeners and system observers for the life of the app.
export const crypto = new Crypto();
export const device = new Device();
export const dialog = new Dialog();
export const secureStore = new SecureStore();

export const toHex = (bytes: Uint8Array): string => Hex.encode(bytes);
export const fromHex = (hex: string): Uint8Array => Result.getOrThrow(Hex.decode(hex));
