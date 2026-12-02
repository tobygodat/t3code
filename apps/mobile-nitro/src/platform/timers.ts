// NitroUI's timers reject what browsers and React Native accept: clearing an undefined or null id,
// and a missing delay. Shared code relies on both (e.g. `clearTimeout(ref.current)` before any timer).
type TimerCallback = (...args: Array<unknown>) => void;
type TimerId = ReturnType<typeof setTimeout>;

const nativeSetTimeout = globalThis.setTimeout;
const nativeClearTimeout = globalThis.clearTimeout;
const nativeSetInterval = globalThis.setInterval;
const nativeClearInterval = globalThis.clearInterval;

const delay = (ms: unknown): number => (typeof ms === "number" && ms > 0 ? ms : 0);
const bind = (callback: TimerCallback, args: Array<unknown>) =>
  args.length === 0 ? callback : () => callback(...args);

globalThis.setTimeout = ((callback: TimerCallback, ms?: number, ...args: Array<unknown>) =>
  nativeSetTimeout(bind(callback, args), delay(ms))) as typeof setTimeout;
globalThis.setInterval = ((callback: TimerCallback, ms?: number, ...args: Array<unknown>) =>
  nativeSetInterval(bind(callback, args), delay(ms))) as typeof setInterval;
globalThis.clearTimeout = ((id?: TimerId | null) => {
  if (id != null) nativeClearTimeout(id);
}) as typeof clearTimeout;
globalThis.clearInterval = ((id?: TimerId | null) => {
  if (id != null) nativeClearInterval(id);
}) as typeof clearInterval;
