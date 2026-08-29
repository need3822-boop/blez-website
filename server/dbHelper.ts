import { Database } from 'sql.js';
import { getDb, persistDb } from './db.js';

export async function queryAll<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  const db = await getDb();
  const stmt = db.prepare(sql);
  if (params.length > 0) {
    stmt.bind(params);
  }
  
  const results: T[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    results.push(row as unknown as T);
  }
  stmt.free();
  return results;
}

export async function queryOne<T = any>(sql: string, params: any[] = []): Promise<T | null> {
  const rows = await queryAll<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export async function runQuery(sql: string, params: any[] = []): Promise<void> {
  const db = await getDb();
  db.run(sql, params);
  persistDb();
}

export async function executeTransaction(callback: (db: Database) => void): Promise<void> {
  const db = await getDb();
  try {
    db.run("BEGIN TRANSACTION;");
    callback(db);
    db.run("COMMIT;");
    persistDb();
  } catch (error) {
    db.run("ROLLBACK;");
    throw error;
  }
}
