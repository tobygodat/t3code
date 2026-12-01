import { Android, iOS, type HybridObject } from "nitro-core";

export * from "#nitro/Database";

/**
 * One SQLite connection. Statements run in call order on a serial background queue.
 * Bound parameters and result rows cross as JSON: an array of values in, an array of row objects out.
 */
@iOS({ language: "swift", implementation: { className: "HybridDatabase" } })
@Android({ language: "kotlin", implementation: { className: "HybridDatabase" } })
export declare class Database extends HybridObject {
  /** Opens or creates `name` in the app's private data directory. */
  public constructor(name: string);
  /** Runs one or more statements without parameters. */
  execute(sql: string): Promise<void>;
  /** Runs one statement and resolves the JSON array of its rows. */
  query(sql: string, paramsJson: string): Promise<string>;
  /** Runs one statement and resolves the number of rows it changed. */
  run(sql: string, paramsJson: string): Promise<number>;
  /** Starts an exclusive transaction on this connection. */
  beginTransaction(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
  close(): Promise<void>;
}
