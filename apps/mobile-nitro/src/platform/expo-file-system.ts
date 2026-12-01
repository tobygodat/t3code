import { FileSystem } from "app-filesystem";
import { unsupported } from "./unsupported";

const native = new FileSystem();

type PathPart = string | File | Directory;

const pathOf = (part: PathPart) =>
  typeof part === "string" ? decodeURI(part.replace(/^file:\/\//, "")) : part.path;

function join(parts: ReadonlyArray<PathPart>): string {
  const path = parts
    .map(pathOf)
    .join("/")
    .replace(/\/{2,}/g, "/");
  return path.length > 1 ? path.replace(/\/$/, "") : path;
}

const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);
const parentOf = (path: string) => path.slice(0, Math.max(path.lastIndexOf("/"), 1));
const destinationOf = (from: string, to: File | Directory) =>
  to instanceof Directory ? `${to.path}/${nameOf(from)}` : to.path;

const mimeTypes: Record<string, string> = {
  gif: "image/gif",
  heic: "image/heic",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  json: "application/json",
  md: "text/markdown",
  mov: "video/quicktime",
  mp4: "video/mp4",
  pdf: "application/pdf",
  png: "image/png",
  txt: "text/plain",
  webp: "image/webp",
};

export enum FileMode {
  ReadOnly = "r",
  WriteOnly = "w",
  ReadWrite = "rw",
}

export enum UploadType {
  BINARY_CONTENT = 0,
  MULTIPART = 1,
}

export interface FileHandle {
  readBytes(length: number): Promise<Uint8Array>;
  writeBytes(bytes: Uint8Array): Promise<void>;
  close(): void;
}

export class File {
  path: string;

  constructor(...parts: PathPart[]) {
    this.path = join(parts);
  }

  get uri(): string {
    return `file://${encodeURI(this.path)}`;
  }

  get name(): string {
    return nameOf(this.path);
  }

  get extension(): string {
    const dot = this.name.lastIndexOf(".");
    return dot === -1 ? "" : this.name.slice(dot);
  }

  get type(): string {
    return mimeTypes[this.extension.slice(1).toLowerCase()] ?? "";
  }

  get exists(): boolean {
    const info = native.info(this.path);
    return info.exists && !info.isDirectory;
  }

  get size(): number {
    return native.info(this.path).size;
  }

  get parentDirectory(): Directory {
    return new Directory(parentOf(this.path));
  }

  text(): Promise<string> {
    return native.readText(this.path);
  }

  base64(): Promise<string> {
    return native.readBase64(this.path);
  }

  write(content: string | Uint8Array, options?: { encoding?: "utf8" | "base64" }): void {
    if (typeof content !== "string") {
      native.writeBase64(this.path, globalThis.btoa(String.fromCharCode(...content)));
    } else if (options?.encoding === "base64") {
      native.writeBase64(this.path, content);
    } else {
      native.writeText(this.path, content);
    }
  }

  create(options?: { intermediates?: boolean; overwrite?: boolean }): void {
    if (this.exists && options?.overwrite !== true) throw new Error(`${this.uri} already exists.`);
    if (options?.intermediates === true) native.makeDirectory(parentOf(this.path));
    native.writeText(this.path, "");
  }

  delete(): void {
    native.remove(this.path);
  }

  copy(destination: File | Directory): void {
    native.copy(this.path, destinationOf(this.path, destination));
  }

  copySync(destination: File | Directory, options?: { overwrite?: boolean }): void {
    const to = destinationOf(this.path, destination);
    if (native.info(to).exists) {
      if (options?.overwrite !== true) throw new Error(`${destination.uri} already exists.`);
      native.remove(to);
    }
    native.copy(this.path, to);
  }

  move(destination: File | Directory): void {
    const to = destinationOf(this.path, destination);
    native.move(this.path, to);
    this.path = to;
  }

  moveSync(destination: File | Directory, options?: { overwrite?: boolean }): void {
    if (options?.overwrite !== true && native.info(destinationOf(this.path, destination)).exists) {
      throw new Error(`${destination.uri} already exists.`);
    }
    this.move(destination);
  }

  open(_mode?: FileMode): FileHandle {
    return unsupported("File handles");
  }

  upload(
    _url: string,
    _options: {
      httpMethod?: string;
      uploadType?: UploadType;
      headers?: Record<string, string>;
      signal?: AbortSignal;
      onProgress?: (progress: { bytesSent: number; totalBytes: number }) => void;
    },
  ): Promise<{ status: number; body: string }> {
    return unsupported("File upload");
  }
}

export class Directory {
  readonly path: string;

  constructor(...parts: PathPart[]) {
    this.path = join(parts);
  }

  get uri(): string {
    return `file://${encodeURI(this.path)}/`;
  }

  get name(): string {
    return nameOf(this.path);
  }

  get exists(): boolean {
    return native.info(this.path).isDirectory;
  }

  get parentDirectory(): Directory {
    return new Directory(parentOf(this.path));
  }

  create(options?: { intermediates?: boolean; idempotent?: boolean }): void {
    if (this.exists) {
      if (options?.idempotent === true) return;
      throw new Error(`${this.uri} already exists.`);
    }
    if (options?.intermediates !== true && !native.info(parentOf(this.path)).isDirectory) {
      throw new Error(`${this.parentDirectory.uri} does not exist.`);
    }
    native.makeDirectory(this.path);
  }

  delete(): void {
    native.remove(this.path);
  }

  list(): Array<File | Directory> {
    return native.list(this.path).map((name) => {
      const path = `${this.path}/${name}`;
      return native.info(path).isDirectory ? new Directory(path) : new File(path);
    });
  }
}

export const Paths = {
  get document() {
    return new Directory(native.documentDirectory);
  },
  get cache() {
    return new Directory(native.cacheDirectory);
  },
};
