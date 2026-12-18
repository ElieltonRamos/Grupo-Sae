import * as fs from 'fs';
import * as path from 'path';
import * as mariadb from 'mariadb';
import { dumpDatabase } from './database-dump.js';
import { dropAllTables, ensureDatabase } from './database-migrate.js';
import type { DbConfig } from './db-config.js';

export const BACKUPS_TO_KEEP = 7;

export function getBackupDir(): string {
  return path.resolve('backups');
}

export function hasBackupToday(): boolean {
  const dir = getBackupDir();
  if (!fs.existsSync(dir)) return false;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  return fs
    .readdirSync(dir)
    .filter((name) => name.startsWith('backup-') && name.endsWith('.sql'))
    .some((name) => {
      const stats = fs.statSync(path.join(dir, name));
      return stats.size > 0 && stats.mtime >= startOfDay;
    });
}

export async function runBackup(config: DbConfig): Promise<string> {
  const dir = getBackupDir();
  fs.mkdirSync(dir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/:/g, '-').slice(0, 19);
  const file = path.join(dir, `backup-${timestamp}.sql`);

  await dumpDatabase(config, file);

  // Remove os antigos somente depois do novo backup concluído
  fs.readdirSync(dir)
    .filter((name) => name.startsWith('backup-') && name.endsWith('.sql'))
    .sort()
    .slice(0, -BACKUPS_TO_KEEP)
    .forEach((name) => fs.unlinkSync(path.join(dir, name)));

  return file;
}

async function* readSqlStatements(file: string): AsyncGenerator<string> {
  let buffer = '';
  let quote: string | null = null;
  let escaped = false;
  let lineComment = false;

  for await (const chunk of fs.createReadStream(file, { encoding: 'utf-8' })) {
    for (const char of chunk as string) {
      if (lineComment) {
        if (char === '\n') lineComment = false;
        continue;
      }

      if (quote) {
        buffer += char;
        if (escaped) escaped = false;
        else if (char === '\\' && quote !== '`') escaped = true;
        else if (char === quote) quote = null;
        continue;
      }

      if (char === "'" || char === '"' || char === '`') {
        quote = char;
        buffer += char;
      } else if (char === '-' && buffer.endsWith('-')) {
        buffer = buffer.slice(0, -1);
        lineComment = true;
      } else if (char === ';') {
        const statement = buffer.trim();
        buffer = '';
        if (statement) yield statement;
      } else {
        buffer += char;
      }
    }
  }

  if (buffer.trim()) yield buffer.trim();
}

export async function runRestore(config: DbConfig): Promise<void> {
  const file = path.resolve('backup.sql');
  if (!fs.existsSync(file)) throw new Error(`Arquivo não encontrado: ${file}`);

  await ensureDatabase(config);
  await dropAllTables(config);

  const conn = await mariadb.createConnection(config);

  try {
    let count = 0;
    for await (const statement of readSqlStatements(file)) {
      await conn.query(statement);
      count++;
    }
    console.log(`✅ Backup restaurado (${count} statements)`);
  } finally {
    await conn.end().catch(() => undefined);
  }
}
