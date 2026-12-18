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
