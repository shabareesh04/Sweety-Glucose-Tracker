import pool, { testDbConnection } from '../config/db.js';

async function runConnectionTest() {
  if (!process.env.DB_PASSWORD) {
    console.error(
      'PostgreSQL password is not set. Copy server/.env.example to server/.env and set DB_PASSWORD.'
    );
    process.exitCode = 1;
    await pool.end();
    return;
  }

  try {
    const info = await testDbConnection();
    console.log('PostgreSQL connection successful!');
    console.log(`Database : ${info.current_database}`);
    console.log(`User     : ${info.current_user}`);
    console.log(`Version  : ${info.version}`);

    // Verify expected tables exist
    const tablesResult = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);
    const tableNames = tablesResult.rows.map((row) => row.table_name);
    console.log(`Tables   : ${tableNames.length ? tableNames.join(', ') : '(none yet)'}`);
  } catch (error) {
    console.error('PostgreSQL connection failed:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

runConnectionTest();
