import type { PGlite, Transaction } from "@electric-sql/pglite";
import type { Sql } from "postgres";

type Executor = Pick<PGlite, "query"> | Pick<Transaction, "query">;

const ISOLATED_DB_SYMBOL = Symbol.for("borikipr.isolated-signing-pglite");
const QUERY_FRAGMENT = Symbol("isolated-query-fragment");

type Fragment = { [QUERY_FRAGMENT]: (parameters: unknown[]) => string };

function bind(value: unknown, parameters: unknown[]): string {
  if (typeof value === "object" && value !== null && QUERY_FRAGMENT in value) {
    return (value as Fragment)[QUERY_FRAGMENT](parameters);
  }
  parameters.push(value);
  return `$${parameters.length}`;
}

async function isolatedDatabase(databasePath: string) {
  const state = globalThis as typeof globalThis & {
    [ISOLATED_DB_SYMBOL]?: Promise<PGlite>;
  };
  state[ISOLATED_DB_SYMBOL] ??= import("@electric-sql/pglite").then(async ({ PGlite }) => {
    const database = new PGlite(databasePath);
    await database.waitReady;
    return database;
  });
  return state[ISOLATED_DB_SYMBOL];
}

function createExecutor(executor: () => Promise<Executor>) {
  const tagged = <T extends readonly Record<string, unknown>[]>(
    strings: TemplateStringsArray | readonly unknown[],
    ...values: readonly unknown[]
  ) => {
    if (!("raw" in strings)) {
      return {
        [QUERY_FRAGMENT]: (parameters: unknown[]) =>
          `(${strings.map((value) => bind(value, parameters)).join(", ") || "null"})`,
      };
    }
    const compile = (parameters: unknown[]) => strings.reduce(
      (text, part, index) => index === 0 ? part : text + bind(values[index - 1], parameters) + part, "",
    );
    let execution: Promise<T> | undefined;
    return {
      [QUERY_FRAGMENT]: compile,
      then: <Result>(resolve: (value: T) => Result, reject: (reason: unknown) => Result) => {
        execution ??= (async () => {
          const parameters: unknown[] = [];
          const result = await (await executor()).query(compile(parameters), parameters);
          return result.rows as unknown as T;
        })();
        return execution.then(resolve, reject);
      },
    };
  };
  tagged.unsafe = async <T extends readonly Record<string, unknown>[]>(
    query: string,
    parameters: readonly unknown[] = []
  ): Promise<T> => {
    const result = await (await executor()).query(query, [...parameters]);
    return result.rows as unknown as T;
  };
  return tagged;
}

export function createIsolatedPGliteSql(databasePath: string): Sql {
  const root = createExecutor(() => isolatedDatabase(databasePath)) as
    ReturnType<typeof createExecutor> & {
      begin<T>(callback: (transaction: Sql) => Promise<T>): Promise<T>;
    };
  root.begin = async <T>(callback: (transaction: Sql) => Promise<T>) => {
    const database = await isolatedDatabase(databasePath);
    return database.transaction(async (transaction) => {
      const sql = createExecutor(async () => transaction) as unknown as Sql;
      return callback(sql);
    });
  };
  return root as unknown as Sql;
}
