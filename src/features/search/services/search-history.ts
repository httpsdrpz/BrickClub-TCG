import { openLocalDatabase } from '../../../data/local/database';
import { MAX_SEARCH_TEXT, normalizeSearchText } from './local-search';

async function database() {
  const db = await openLocalDatabase();
  await db.execAsync('CREATE TABLE IF NOT EXISTS brick_search_history(scope TEXT NOT NULL,query_key TEXT NOT NULL,query_text TEXT NOT NULL,used_at INTEGER NOT NULL,PRIMARY KEY(scope,query_key)); CREATE INDEX IF NOT EXISTS brick_search_history_recent ON brick_search_history(scope,used_at DESC)');
  return db;
}
export const searchHistory = {
  async read(scope: string): Promise<string[]> {
    const db = await database();
    const rows = await db.getAllAsync<{ query_text: string }>('SELECT query_text FROM brick_search_history WHERE scope=? ORDER BY used_at DESC,query_key ASC LIMIT 8', scope);
    return rows.map(row => row.query_text);
  },
  async remember(scope: string, text: string) {
    const term = text.trim();
    if (!term || term.length > MAX_SEARCH_TEXT || Array.from(term).some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) return;
    const db = await database();
    await db.withExclusiveTransactionAsync(async tx => {
      await tx.runAsync('INSERT OR REPLACE INTO brick_search_history VALUES(?,?,?,?)', scope, normalizeSearchText(term), term, Date.now());
      await tx.runAsync('DELETE FROM brick_search_history WHERE scope=? AND query_key NOT IN (SELECT query_key FROM brick_search_history WHERE scope=? ORDER BY used_at DESC,query_key ASC LIMIT 20)', scope, scope);
    });
  },
  async clear(scope: string) { const db = await database(); await db.runAsync('DELETE FROM brick_search_history WHERE scope=?', scope); },
};
