import * as fs from 'fs';
import * as mariadb from 'mariadb';
import type { DbConfig } from './db-config';

const BATCH_SIZE = 500;

export async function dumpDatabase(config: DbConfig, outputFile: string): Promise<void> {
  const conn = await mariadb.createConnection({
    ...config,
    dateStrings: true,
    bigIntAsNumber: true,
    autoJsonMap: false,
  });

  const file = await fs.promises.open(outputFile, 'w');

  const serialize = (value: unknown): string => {
    if (value !== null && typeof value === 'object' && !Buffer.isBuffer(value) && !(value instanceof Date)) {
      return conn.escape(JSON.stringify(value));
    }
    return conn.escape(value);
  };

  try {
    await conn.query('START TRANSACTION WITH CONSISTENT SNAPSHOT');
    await file.write(
      "SET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS=0;\nSET UNIQUE_CHECKS=0;\nSET SQL_MODE='NO_AUTO_VALUE_ON_ZERO';\n\n",
    );

    const tables = await conn.query<{ name: string }[]>(
      `SELECT TABLE_NAME AS name FROM information_schema.TABLES
        WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE'
        ORDER BY TABLE_NAME`,
      [config.database],
    );

    for (const { name } of tables) {
      const tableId = conn.escapeId(name);
      const [create] = await conn.query<Record<string, string>[]>(`SHOW CREATE TABLE ${tableId}`);

      await file.write(`-- Tabela ${name}\nDROP TABLE IF EXISTS ${tableId};\n${create['Create Table']};\n\n`);

      let columns = '';
      let batch: string[] = [];

      const flush = async (): Promise<void> => {
        if (batch.length === 0) return;
        await file.write(`INSERT INTO ${tableId} (${columns}) VALUES\n${batch.join(',\n')};\n`);
        batch = [];
      };

      for await (const row of conn.queryStream(`SELECT * FROM ${tableId}`) as AsyncIterable<Record<string, unknown>>) {
        const keys = Object.keys(row);
        columns ||= keys.map((column) => conn.escapeId(column)).join(', ');
        batch.push(`(${keys.map((key) => serialize(row[key])).join(', ')})`);
        if (batch.length >= BATCH_SIZE) await flush();
      }

      await flush();
      await file.write('\n');
    }

    await file.write('SET FOREIGN_KEY_CHECKS=1;\nSET UNIQUE_CHECKS=1;\n');
    await conn.query('COMMIT');
  } catch (error) {
    await fs.promises.rm(outputFile, { force: true });
    throw error;
  } finally {
    await file.close().catch(() => undefined);
    await conn.end().catch(() => undefined);
  }
}
