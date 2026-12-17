import * as bcrypt from 'bcryptjs';
import * as mariadb from 'mariadb';
import type { DbConfig } from './db-config';
import { ask, askHidden } from './prompt';

// TODO: alterar antes de commitar
const ROOT_EMAIL = 'root@gruposae.com.br';
const ROOT_PASSWORD = 'impostoeroubo';

export async function runSeeds(config: DbConfig): Promise<void> {
  const email = (await ask('   Email do admin: ')).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Email inválido');
  if (email === ROOT_EMAIL) throw new Error('Esse email é reservado ao root');

  const password = await askHidden('   Senha (mínimo 6 caracteres): ');
  if (password.length < 6) throw new Error('A senha deve ter no mínimo 6 caracteres');
  if (password !== (await askHidden('   Confirme a senha: '))) throw new Error('As senhas não conferem');

  const conn = await mariadb.createConnection(config);

  try {
    const upsert = async (userEmail: string, userPassword: string) =>
      conn.query(
        `INSERT INTO admin_users (email, password_hash, role, active, created_at, updated_at)
         VALUES (?, ?, 'admin', true, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))
         ON DUPLICATE KEY UPDATE
           password_hash = VALUES(password_hash),
           role = 'admin',
           active = true,
           updated_at = UTC_TIMESTAMP(3)`,
        [userEmail, await bcrypt.hash(userPassword, 10)],
      );

    await upsert(ROOT_EMAIL, ROOT_PASSWORD);
    await upsert(email, password);
    console.log('✅ Usuários criados/atualizados');
  } finally {
    await conn.end();
  }
}
