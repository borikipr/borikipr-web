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
  function query<T extends readonly Record<string, unknown>[]>(compile: Fragment[typeof QUERY_FRAGMENT]) {
    let execution: Promise<T> | undefined;
    const run = () => execution ??= (async () => {
      const parameters: unknown[] = [];
      const result = await (await executor()).query(compile(parameters), parameters);
      return result.rows as unknown as T;
    })();
    return {
      [QUERY_FRAGMENT]: compile,
      then: <Result>(resolve: (value: T) => Result, reject: (reason: unknown) => Result) => run().then(resolve, reject),
      catch: <Result>(reject: (reason: unknown) => Result) => run().catch(reject),
      finally: (callback: () => void) => run().finally(callback),
    };
  }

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
    return query<T>(compile);
  };
  tagged.unsafe = <T extends readonly Record<string, unknown>[]>(
    text: string,
    parameters: readonly unknown[] = []
  ) => {
    const pending = query<T>((bound) => {
      bound.push(...parameters);
      return text;
    });
    return {
      ...pending,
      [QUERY_FRAGMENT]: () => {
        if (parameters.length) throw new Error("Parameterized unsafe SQL is only supported as a standalone isolated query.");
        return text;
      },
    };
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
