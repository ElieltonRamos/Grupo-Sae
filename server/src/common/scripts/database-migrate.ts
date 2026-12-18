import { createHash, randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import * as mariadb from 'mariadb';
import type { DbConfig } from './db-config';

interface MigrationRow {
  migration_name: string;
  finished_at: Date | null;
}

export function findMigrationsDir(): string {
  const dir = path.resolve('migrations');

  if (!fs.existsSync(dir)) {
    throw new Error(`Pasta de migrations não encontrada. Caminho esperado: ${dir}`);
  }

  console.log(`📁 Migrations encontradas em: ${dir}`);
  return dir;
}

function listMigrations(dir: string): string[] {
  return fs
    .readdirSync(dir)
    .filter((name) => fs.existsSync(path.join(dir, name, 'migration.sql')))
    .sort();
}

export async function ensureDatabase(config: DbConfig): Promise<void> {
  const { database, ...server } = config;
  const conn = await mariadb.createConnection(server);

  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS ${conn.escapeId(database)}`);
  } finally {
    await conn.end();
  }
}

// Mesma estrutura usada pelo Prisma
async function getApplied(conn: mariadb.Connection): Promise<MigrationRow[]> {
  await conn.query(`
    CREATE TABLE IF NOT EXISTS _prisma_migrations (
      id VARCHAR(36) PRIMARY KEY,
      checksum VARCHAR(64) NOT NULL,
      finished_at DATETIME(3),
      migration_name VARCHAR(255) NOT NULL,
      logs TEXT,
      rolled_back_at DATETIME(3),
      started_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      applied_steps_count INT UNSIGNED NOT NULL DEFAULT 0
    )
  `);

  return conn.query<MigrationRow[]>(
    'SELECT migration_name, finished_at FROM _prisma_migrations WHERE rolled_back_at IS NULL',
  );
}

export async function runMigrations(config: DbConfig): Promise<void> {
  const dir = findMigrationsDir();
  await ensureDatabase(config);

  const conn = await mariadb.createConnection({ ...config, multipleStatements: true });

  try {
    const applied = await getApplied(conn);

    const failed = applied.find((m) => !m.finished_at);
    if (failed) {
      throw new Error(`Migration com falha anterior: ${failed.migration_name}. Corrija o banco antes de continuar.`);
    }

    const done = new Set(applied.map((m) => m.migration_name));
    const pending = listMigrations(dir).filter((name) => !done.has(name));

    for (const name of pending) {
      const sql = fs.readFileSync(path.join(dir, name, 'migration.sql'), 'utf-8');
      const id = randomUUID();
      const checksum = createHash('sha256').update(sql).digest('hex');

      console.log(`   ⏳ ${name}`);

      await conn.query(
        'INSERT INTO _prisma_migrations (id, checksum, migration_name, started_at) VALUES (?, ?, ?, UTC_TIMESTAMP(3))',
        [id, checksum, name],
      );

      try {
        await conn.query(sql);
      } catch (error) {
        await conn.query('UPDATE _prisma_migrations SET logs = ? WHERE id = ?', [String(error), id]);
        throw error;
      }

      await conn.query(
        'UPDATE _prisma_migrations SET finished_at = UTC_TIMESTAMP(3), applied_steps_count = 1 WHERE id = ?',
        [id],
      );
    }

    console.log(`✅ Migrations aplicadas: ${pending.length}`);
  } finally {
    await conn.end();
  }
}

export async function showStatus(config: DbConfig): Promise<void> {
  const dir = findMigrationsDir();
  const conn = await mariadb.createConnection(config);

  try {
    const applied = await getApplied(conn);
    const done = new Set(applied.filter((m) => m.finished_at).map((m) => m.migration_name));
    const pending = listMigrations(dir).filter((name) => !done.has(name));

    console.log(`✅ Online: ${config.database}@${config.host}:${config.port}`);
    console.log(`   Aplicadas: ${done.size}`);
    console.log(`   Pendentes: ${pending.length}`);
    pending.forEach((name) => console.log(`      - ${name}`));
  } finally {
    await conn.end();
  }
}

export async function dropAllTables(config: DbConfig): Promise<void> {
  const conn = await mariadb.createConnection(config);

  try {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');

    const tables = await conn.query<{ name: string }[]>(
      'SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?',
      [config.database],
    );

    for (const { name } of tables) {
      await conn.query(`DROP TABLE IF EXISTS ${conn.escapeId(name)}`);
    }
  } finally {
    await conn.end();
  }
}
