// Hermes has no FormData and React Native's isn't loaded. Effect's HttpApiClient checks
// `payload instanceof FormData` on every request with a body; nitro-networking sends any
// object with append/forEach as multipart.
type FormDataValue = string | object;

class FormDataPolyfill {
  readonly #entries: Array<[string, FormDataValue]> = [];

  append(name: string, value: FormDataValue): void {
    this.#entries.push([String(name), typeof value === "object" ? value : String(value)]);
  }

  set(name: string, value: FormDataValue): void {
    this.delete(name);
    this.append(name, value);
  }

  delete(name: string): void {
    for (let index = this.#entries.length - 1; index >= 0; index--) {
      if (this.#entries[index]![0] === name) this.#entries.splice(index, 1);
    }
  }

  get(name: string): FormDataValue | null {
    return this.#entries.find(([key]) => key === name)?.[1] ?? null;
  }

  getAll(name: string): FormDataValue[] {
    return this.#entries.filter(([key]) => key === name).map(([, value]) => value);
  }

  has(name: string): boolean {
    return this.#entries.some(([key]) => key === name);
  }

  forEach(callback: (value: FormDataValue, name: string, parent: FormDataPolyfill) => void): void {
    for (const [name, value] of this.#entries) callback(value, name, this);
  }

  *entries(): IterableIterator<[string, FormDataValue]> {
    yield* this.#entries;
  }

  *keys(): IterableIterator<string> {
    for (const [name] of this.#entries) yield name;
  }

  *values(): IterableIterator<FormDataValue> {
    for (const [, value] of this.#entries) yield value;
  }

  [Symbol.iterator](): IterableIterator<[string, FormDataValue]> {
    return this.entries();
  }
}

if (typeof globalThis.FormData !== "function") {
  globalThis.FormData = FormDataPolyfill as unknown as typeof globalThis.FormData;
}
