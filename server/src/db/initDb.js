import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function initializeDatabase() {
  if (!process.env.DB_PASSWORD) {
    console.error(
      'PostgreSQL password is not set. Copy server/.env.example to server/.env and set DB_PASSWORD.'
    );
    process.exitCode = 1;
    await pool.end();
    return;
  }

  const sqlPath = path.join(__dirname, 'init.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');

  try {
    await pool.query(sql);
    console.log('Database tables initialized successfully (users, readings).');
  } catch (error) {
    console.error('Failed to initialize database tables:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

initializeDatabase();
