// Hermes has no structuredClone; Expo polyfills it for apps/mobile. GT clones plain translation data with it.
function clone(value: unknown, seen: Map<object, unknown>): unknown {
  if (typeof value === "function")
    throw new TypeError("structuredClone: functions can not be cloned");
  if (typeof value !== "object" || value === null) return value;
  const existing = seen.get(value);
  if (existing !== undefined) return existing;
  if (value instanceof Date) return new Date(value.getTime());
  if (value instanceof RegExp) return new RegExp(value.source, value.flags);
  if (value instanceof ArrayBuffer) return value.slice(0);
  if (ArrayBuffer.isView(value)) {
    const view = value as unknown as { slice(): unknown };
    return view.slice();
  }
  if (value instanceof Map) {
    const copy = new Map();
    seen.set(value, copy);
    for (const [key, entry] of value) copy.set(clone(key, seen), clone(entry, seen));
    return copy;
  }
  if (value instanceof Set) {
    const copy = new Set();
    seen.set(value, copy);
    for (const entry of value) copy.add(clone(entry, seen));
    return copy;
  }
  const copy: Record<string, unknown> = Array.isArray(value)
    ? ([] as unknown as Record<string, unknown>)
    : {};
  seen.set(value, copy);
  for (const key of Object.keys(value)) {
    copy[key] = clone((value as Record<string, unknown>)[key], seen);
  }
  return copy;
}

if (typeof globalThis.structuredClone !== "function") {
  globalThis.structuredClone = <T>(value: T): T => clone(value, new Map()) as T;
}
