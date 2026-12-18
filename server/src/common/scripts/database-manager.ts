#!/usr/bin/env node

import { runBackup, runRestore } from './database-backup';
import { dropAllTables, runMigrations, showStatus, findMigrationsDir } from './database-migrate';
import { runSeeds } from './database-seed';
import { getDbConfig } from './db-config';
import { ask } from './prompt';

const MENU = `
GERENCIADOR DE BANCO - GRUPO SAE
  1 - Rodar migrations (cria o banco)
  2 - Criar/atualizar admin
  3 - Resetar banco
  4 - Ver status
  5 - Fazer backup
  6 - Restaurar backup (backup.sql)
  0 - Sair
`;

const confirm = async (message: string) => (await ask(`${message} (sim/não): `)).toLowerCase() === 'sim';

async function main(): Promise<void> {
  const config = getDbConfig();

  while (true) {
    console.log(MENU);

    try {
      switch (await ask('Opção: ')) {
        case '1':
          await runMigrations(config);
          break;
        case '2':
          await runSeeds(config);
          break;
        case '3':
          if (await confirm('Isso DELETA todos os dados. Confirma?')) {
            findMigrationsDir();
            await dropAllTables(config);
            await runMigrations(config);
            await runSeeds(config);
          }
          break;
        case '4':
          await showStatus(config);
          break;
        case '5':
          await runBackup(config);
          break;
        case '6':
          if (await confirm('Isso SOBRESCREVE os dados atuais. Confirma?')) {
            await runRestore(config);
          }
          break;
        case '0':
          return;
        default:
          console.log('Opção inválida');
      }
    } catch (error) {
      console.error('❌', error instanceof Error ? error.message : error);
    }
  }
}

main().catch((error: unknown) => {
  console.error('❌ Erro fatal:', error instanceof Error ? error.message : error);
  process.exit(1);
});
