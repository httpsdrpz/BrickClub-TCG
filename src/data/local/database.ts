import { openDatabaseAsync } from 'expo-sqlite';

let connection: ReturnType<typeof openDatabaseAsync> | undefined;
export function openLocalDatabase() {
  connection ??= openDatabaseAsync('brickclub-tcg.db').catch(error => { connection = undefined; throw error; });
  return connection;
}

