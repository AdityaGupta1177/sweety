const { Pool, types } = require('pg');
const env = require('./env');

// Return PostgreSQL DATE columns (OID 1082) as raw 'YYYY-MM-DD' strings
// instead of JS Date objects to prevent timezone shifting.
types.setTypeParser(1082, (val) => val);

const pool = new Pool({
  connectionString: env.databaseUrl,
});

function query(text, params) {
  return pool.query(text, params);
}

async function closePool() {
  await pool.end();
}

module.exports = { pool, query, closePool };
