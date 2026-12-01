import type * as Socket from "effect/socket/Socket";
import { WebSocket as NativeWebSocket } from "nitro-networking";

type EventType = "open" | "message" | "error" | "close";

interface Listener {
  readonly listener: (event: Socket.WebSocketEvent) => void;
  readonly once: boolean;
}

/**
 * The WHATWG WebSocket subset Effect's socket layer uses, over nitro-networking.
 * nitro-networking reports no close codes, so a close we didn't start reads as abnormal (1006).
 */
export class WebSocket implements Socket.WebSocketLike {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;

  readonly url: string;
  readyState: number = WebSocket.CONNECTING;
  binaryType = "arraybuffer";

  readonly #native: NativeWebSocket;
  readonly #listeners = new Map<EventType, Array<Listener>>();
  #closeCode = 1006;
  #closeReason = "";

  constructor(url: string) {
    this.url = url;
    this.#native = new NativeWebSocket(url);
    this.#native.addOnOpenedListener(() => {
      this.readyState = WebSocket.OPEN;
      this.#emit("open", { type: "open" });
    });
    this.#native.addOnMessageReceivedListener((data) => {
      this.#emit("message", { type: "message", data });
    });
    this.#native.addOnErrorListener((error) => {
      this.#emit("error", { type: "error", message: error.message });
    });
    this.#native.addOnClosedListener(() => {
      this.readyState = WebSocket.CLOSED;
      this.#emit("close", { type: "close", code: this.#closeCode, reason: this.#closeReason });
    });
  }

  addEventListener(
    type: EventType,
    listener: (event: Socket.WebSocketEvent) => void,
    options?: { readonly once?: boolean },
  ): void {
    const listeners = this.#listeners.get(type) ?? [];
    if (listeners.some((entry) => entry.listener === listener)) return;
    listeners.push({ listener, once: options?.once === true });
    this.#listeners.set(type, listeners);
  }

  removeEventListener(type: EventType, listener: (event: Socket.WebSocketEvent) => void): void {
    const listeners = this.#listeners.get(type);
    if (listeners === undefined) return;
    this.#listeners.set(
      type,
      listeners.filter((entry) => entry.listener !== listener),
    );
  }

  send(data: string | Uint8Array<ArrayBuffer>): void {
    if (this.readyState === WebSocket.CONNECTING) throw new Error("WebSocket is still connecting.");
    if (this.readyState !== WebSocket.OPEN) return;
    const payload =
      typeof data === "string"
        ? data
        : data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    this.#native.send(payload).catch((error: unknown) => {
      this.#emit("error", { type: "error", message: String(error) });
    });
  }

  close(code = 1000, reason = ""): void {
    if (this.readyState >= WebSocket.CLOSING) return;
    this.readyState = WebSocket.CLOSING;
    this.#closeCode = code;
    this.#closeReason = reason;
    this.#native.close();
  }

  #emit(type: EventType, event: Socket.WebSocketEvent & { readonly message?: string }): void {
    const listeners = this.#listeners.get(type);
    if (listeners === undefined) return;
    this.#listeners.set(
      type,
      listeners.filter((entry) => !entry.once),
    );
    for (const entry of listeners) entry.listener(event);
  }
}

// NitroUI's runtime has no WebSocket global; shared code builds sockets from it.
globalThis.WebSocket = WebSocket as unknown as typeof globalThis.WebSocket;
