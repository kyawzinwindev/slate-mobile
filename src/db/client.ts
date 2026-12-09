import * as SQLite from "expo-sqlite";
import {
  CREATE_BOARDS_TABLE_SQL,
  CREATE_NODES_TABLE_SQL,
  CREATE_INDEX_NODES_SQL,
} from "./schema";

const DB_NAME = "slate.db";

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<void> | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync(DB_NAME);
  }
  return dbInstance;
}

export async function initDatabase(): Promise<void> {
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    const db = await getDatabase();

    await db.execAsync(`
                PRAGMA journal_mode = WAL;
                PRAGMA foreign_keys = ON;
                ${CREATE_BOARDS_TABLE_SQL}
                ${CREATE_NODES_TABLE_SQL}
                ${CREATE_INDEX_NODES_SQL}
            `);
  })();

  return initPromise;
}
