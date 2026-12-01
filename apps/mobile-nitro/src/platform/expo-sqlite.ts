import { Database } from "app-database";

type BindValue = string | number | boolean | null;
type BindParams = ReadonlyArray<BindValue>;

export interface SQLiteRunResult {
  readonly changes: number;
}

const toParams = (params: ReadonlyArray<BindValue | BindParams>): string =>
  JSON.stringify(params.length === 1 && Array.isArray(params[0]) ? params[0] : params);

/** The subset of expo-sqlite's SQLiteDatabase that the shared persistence code uses. */
export class SQLiteDatabase {
  #queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly native: Database) {}

  // Calls run one at a time so a transaction can't interleave with statements from other callers.
  #enqueue<T>(work: () => Promise<T>): Promise<T> {
    const result = this.#queue.then(work, work);
    this.#queue = result.catch(() => undefined);
    return result;
  }

  execAsync(sql: string): Promise<void> {
    return this.#enqueue(() => this.native.execute(sql));
  }

  runAsync(sql: string, ...params: Array<BindValue | BindParams>): Promise<SQLiteRunResult> {
    return this.#enqueue(async () => ({ changes: await this.native.run(sql, toParams(params)) }));
  }

  getAllAsync<T>(sql: string, ...params: Array<BindValue | BindParams>): Promise<T[]> {
    return this.#enqueue(
      async () => JSON.parse(await this.native.query(sql, toParams(params))) as T[],
    );
  }

  async getFirstAsync<T>(sql: string, ...params: Array<BindValue | BindParams>): Promise<T | null> {
    const rows = await this.getAllAsync<T>(sql, ...params);
    return rows[0] ?? null;
  }

  withExclusiveTransactionAsync(
    task: (transaction: SQLiteDatabase) => Promise<void>,
  ): Promise<void> {
    return this.#enqueue(async () => {
      const transaction = new SQLiteDatabase(this.native);
      await this.native.beginTransaction();
      try {
        await task(transaction);
        await this.native.commit();
      } catch (error) {
        await this.native.rollback();
        throw error;
      }
    });
  }

  closeAsync(): Promise<void> {
    return this.#enqueue(() => this.native.close());
  }
}

export async function openDatabaseAsync(name: string): Promise<SQLiteDatabase> {
  return new SQLiteDatabase(new Database(name));
}
