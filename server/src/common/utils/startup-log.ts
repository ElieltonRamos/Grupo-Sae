import { Logger } from '@nestjs/common';

const ENV_KEYS = [
  'PORT',
  'ENVIRONMENT',
  'DATABASE_URL',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'CORS_ORIGIN',
  'LICENSE_PRIVATE_KEY',
  'LICENSE_KEY_ID',
];
const SENSITIVE = ['PASSWORD', 'SECRET', 'TOKEN', 'KEY'];
const PUBLIC_KEYS = ['LICENSE_KEY_ID'];

function maskDatabaseUrl(value: string): string {
  try {
    const url = new URL(value);
    if (url.password) url.password = '***';
    return decodeURIComponent(url.toString());
  } catch {
    return '***';
  }
}

function format(key: string, value: string): string {
  if (key === 'DATABASE_URL') return maskDatabaseUrl(value);
  if (PUBLIC_KEYS.includes(key)) return value;
  return SENSITIVE.some((word) => key.includes(word)) ? '***' : value;
}

export function logStartup(version: string): void {
  const logger = new Logger('Startup');

  logger.log(`Versão do servidor: ${version}`);
  ENV_KEYS.forEach((key) => {
    const value = process.env[key];
    logger.log(`${key}: ${value ? format(key, value) : 'não definida'}`);
  });
}
