import { Pool, PoolClient, QueryResult } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const convertQueryPlaceholders = (sql: string): string => {
  let index = 0;
  return sql.replace(/\?/g, () => {
    index += 1;
    return `$${index}`;
  });
};

interface ExtendedPool extends Pool {
  execute: (sql: string, values?: any[]) => Promise<any>;
  getConnection: () => Promise<PoolClient & { execute: (sql: string, values?: any[]) => Promise<any>; beginTransaction: () => Promise<void>; commit: () => Promise<void>; rollback: () => Promise<void> }>;
}

const pool = new Pool(
  process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false },
        max: 10,
      }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432'),
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'bet_responsibility',
        ssl: process.env.DB_HOST?.includes('neon.tech') ? { rejectUnauthorized: false } : false,
        max: 10,
      }
);

const extendedPool = pool as ExtendedPool;

extendedPool.execute = async (sql: string, values: any[] = []) => {
  const convertedSql = convertQueryPlaceholders(sql);
  const result = await pool.query(convertedSql, values);
  return [result.rows, result.fields];
};

extendedPool.getConnection = async () => {
  const client = await pool.connect();
  (client as any).execute = async (sql: string, values: any[] = []) => {
    const convertedSql = convertQueryPlaceholders(sql);
    const result: QueryResult = await client.query(convertedSql, values);
    return [result.rows, result.fields];
  };
  (client as any).beginTransaction = async () => {
    await client.query('BEGIN');
  };
  (client as any).commit = async () => {
    await client.query('COMMIT');
  };
  (client as any).rollback = async () => {
    await client.query('ROLLBACK');
  };
  return client as PoolClient & { execute: (sql: string, values?: any[]) => Promise<any>; beginTransaction: () => Promise<void>; commit: () => Promise<void>; rollback: () => Promise<void> };
};

// Test connection
extendedPool.query('SELECT 1')
  .then(() => {
    console.log('Database connected successfully');
  })
  .catch((err: Error) => {
    console.error('Database connection failed:', err.message);
  });

export default extendedPool;

// Helper function for queries
export const query = async (sql: string, values: any[] = []): Promise<any> => {
  const convertedSql = convertQueryPlaceholders(sql);
  const result = await pool.query(convertedSql, values);
  return result.rows;
};

// Transaction helper
export const transaction = async <T>(callback: (connection: PoolClient & { execute: (sql: string, values?: any[]) => Promise<any>; beginTransaction: () => Promise<void>; commit: () => Promise<void>; rollback: () => Promise<void> }) => Promise<T>): Promise<T> => {
  const connection = await extendedPool.getConnection();

  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
