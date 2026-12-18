import * as fs from 'fs';
import * as path from 'path';
import * as mariadb from 'mariadb';
import { dumpDatabase } from './database-dump';
import { dropAllTables, ensureDatabase } from './database-migrate';
import type { DbConfig } from './db-config';

const MAX_BACKUPS = 5;

export async function runBackup(config: DbConfig): Promise<void> {
  const dir = path.resolve('backups');
  fs.mkdirSync(dir, { recursive: true });

  const timestamp = new Date().toISOString().replace(/:/g, '-').slice(0, 19);
  const file = path.join(dir, `backup-${timestamp}.sql`);

  await dumpDatabase(config, file);

  // Remove os antigos somente depois do novo backup concluído
  fs.readdirSync(dir)
    .filter((name) => name.startsWith('backup-') && name.endsWith('.sql'))
    .sort()
    .slice(0, -MAX_BACKUPS)
    .forEach((name) => fs.unlinkSync(path.join(dir, name)));

  console.log(`✅ Backup: ${file}`);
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

  if (!fs.existsSync(file)) {
    throw new Error(`backup.sql não encontrado. Caminho esperado: ${file}`);
  }

  console.log(`📁 backup.sql encontrado em: ${file}`);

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
