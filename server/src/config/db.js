import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Always load server/.env regardless of the folder where Node is started
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const { Pool } = pg;

// Reusable PostgreSQL connection pool
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'sweety_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  connectionTimeoutMillis: 5000,
});

// Log unexpected errors on idle database clients without exposing credentials
pool.on('error', (error) => {
  console.error('Unexpected PostgreSQL pool error:', error.message);
});

// Helper function to verify the database connection
export async function testDbConnection() {
  const result = await pool.query(
    'SELECT current_database(), current_user, version()'
  );
  return result.rows[0];
}

export default pool;
