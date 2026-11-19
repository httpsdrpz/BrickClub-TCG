import type { SQLiteDatabase } from 'expo-sqlite';

const ready = new WeakMap<SQLiteDatabase, Promise<void>>();
/** Additive and transactional: never rebuild or discard an existing collection. */
export function migrateClubSchema(db: SQLiteDatabase): Promise<void> {
  const existing = ready.get(db);
  if (existing) return existing;
  const migration = db.withExclusiveTransactionAsync(async tx => {
    await tx.execAsync('CREATE TABLE IF NOT EXISTS brick_schema(component TEXT PRIMARY KEY,version INTEGER NOT NULL)');
    // Validate metadata before choosing a version: duplicate component rows could hide a future schema.
    const metadata = await tx.getAllAsync<{ name: string; pk: number }>('PRAGMA table_info(brick_schema)');
    const metadataKeys = metadata.filter(column => column.pk > 0).sort((a, b) => a.pk - b.pk).map(column => column.name);
    if (!metadata.some(column => column.name === 'version') || metadataKeys.length !== 1 || metadataKeys[0] !== 'component') {
      throw new Error('Schema local incompatível. Nenhum dado foi apagado.');
    }
    const row = await tx.getFirstAsync<{ version: number }>('SELECT version FROM brick_schema WHERE component=?', 'club');
    if (row && (!Number.isInteger(row.version) || row.version < 0)) throw new Error('Versão local inválida. Nenhum dado foi apagado.');
    if (row && row.version > 1) throw new Error('Este banco exige uma versão mais recente do aplicativo.');
    await tx.execAsync(`CREATE TABLE IF NOT EXISTS club_cache(user_id TEXT PRIMARY KEY,cards TEXT NOT NULL,entries TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS club_queue(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,card_id TEXT NOT NULL,delta INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS club_queue_user ON club_queue(user_id);
      CREATE TABLE IF NOT EXISTS club_preferences(user_id TEXT PRIMARY KEY,value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS club_recent(user_id TEXT,card_id TEXT,viewed_at INTEGER,PRIMARY KEY(user_id,card_id));`);
    const required = {
      club_cache: ['user_id', 'cards', 'entries'], club_queue: ['id', 'user_id', 'card_id', 'delta'],
      club_preferences: ['user_id', 'value'], club_recent: ['user_id', 'card_id', 'viewed_at'],
    } as const;
    const primaryKeys = {club_cache:['user_id'],club_queue:['id'],club_preferences:['user_id'],club_recent:['user_id','card_id']} as const;
    for (const [table, columns] of Object.entries(required)) {
      // Table names come only from the constant map above, never from user input.
      const actual = await tx.getAllAsync<{ name: string; pk: number }>(`PRAGMA table_info(${table})`);
      if (!columns.every(column => actual.some(row => row.name === column))) throw new Error('Schema local incompatível. Nenhum dado foi apagado.');
      const keys=actual.filter(column=>column.pk>0).sort((a,b)=>a.pk-b.pk).map(column=>column.name);
      if(JSON.stringify(keys)!==JSON.stringify(primaryKeys[table as keyof typeof primaryKeys])) throw new Error('Schema local incompatível. Nenhum dado foi apagado.');
    }
    await tx.execAsync('CREATE INDEX IF NOT EXISTS club_recent_user_viewed ON club_recent(user_id,viewed_at DESC,card_id)');
    await tx.runAsync('INSERT OR REPLACE INTO brick_schema(component,version) VALUES(?,?)', 'club', 1);
  }).catch(error => { ready.delete(db); throw error; });
  ready.set(db, migration);
  return migration;
}
