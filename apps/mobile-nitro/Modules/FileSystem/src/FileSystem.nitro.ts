import { Android, iOS, type HybridObject } from "nitro-core";

export * from "#nitro/FileSystem";

export interface FileInfo {
  exists: boolean;
  isDirectory: boolean;
  size: number;
}

/** File operations on absolute paths. Reads that can be large are asynchronous. */
@iOS({ language: "swift", implementation: { className: "HybridFileSystem" } })
@Android({ language: "kotlin", implementation: { className: "HybridFileSystem" } })
export declare class FileSystem extends HybridObject {
  public constructor();
  /** The app's persistent documents directory, matching expo-file-system's `Paths.document`. */
  readonly documentDirectory: string;
  readonly cacheDirectory: string;
  info(path: string): FileInfo;
  readText(path: string): Promise<string>;
  readBase64(path: string): Promise<string>;
  writeText(path: string, text: string): void;
  writeBase64(path: string, base64: string): void;
  /** Removes a file or a directory with its contents. */
  remove(path: string): void;
  /** Creates a directory and any missing parents. */
  makeDirectory(path: string): void;
  /** Names of a directory's entries. */
  list(path: string): string[];
  copy(from: string, to: string): void;
  /** Moves `from` to `to`, replacing `to` if it exists. */
  move(from: string, to: string): void;
}
