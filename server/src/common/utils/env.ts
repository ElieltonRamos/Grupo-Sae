import { createPrivateKey } from 'crypto';

const REQUIRED = ['PORT', 'ENVIRONMENT', 'DATABASE_URL', 'CORS_ORIGIN', 'LICENSE_PRIVATE_KEY', 'LICENSE_KEY_ID', 'BACKUP_DIR', 'UPLOAD_DIR'] as const;

export function validateEnv(env: Record<string, unknown>) {
  const missing = REQUIRED.filter((key) => !env[key]);
  if (missing.length) {
    throw new Error(`Variáveis de ambiente obrigatórias ausentes: ${missing.join(', ')}`);
  }

  const port = Number(env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('A variável PORT deve ser uma porta válida');
  }

  // No .env a chave pode vir em uma linha, com \n literal no lugar das quebras
  const privateKey = String(env.LICENSE_PRIVATE_KEY).replace(/\\n/g, '\n');

  try {
    const key = createPrivateKey(privateKey);
    if (key.asymmetricKeyType !== 'rsa' || (key.asymmetricKeyDetails?.modulusLength ?? 0) < 2048) {
      throw new Error();
    }
  } catch {
    throw new Error('LICENSE_PRIVATE_KEY inválida: informe uma chave privada RSA (PEM) de pelo menos 2048 bits');
  }

  return { ...env, PORT: port, LICENSE_PRIVATE_KEY: privateKey };
}
