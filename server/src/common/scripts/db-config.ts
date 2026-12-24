export interface DbConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  allowPublicKeyRetrieval: boolean;
}

export function getDbConfig(): DbConfig {
  return {
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: 'password',
    database: 'db_blue_server',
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
