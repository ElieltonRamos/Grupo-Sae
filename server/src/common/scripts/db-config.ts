export interface DbConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  allowPublicKeyRetrieval: boolean;
}

export function getDbConfig(): DbConfig {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL não definida no .env');
  }

  const url = new URL(process.env.DATABASE_URL);

  return {
    host: url.hostname === 'localhost' ? '127.0.0.1' : url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    allowPublicKeyRetrieval: true,
  };
}

export function parseDatabaseUrl(databaseUrl: string): DbConfig {
  const url = new URL(databaseUrl);

  return {
    host: url.hostname === 'localhost' ? '127.0.0.1' : url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.slice(1),
    allowPublicKeyRetrieval: true,
  };
}
