process.env.NODE_ENV = 'test';

const request = require('supertest');
const { pool, closePool } = require('../src/config/db');
const { runMigrations } = require('../database/migrate');

async function resetDatabase() {
  await runMigrations(pool);
  await pool.query('TRUNCATE TABLE readings, users RESTART IDENTITY CASCADE');
}

async function registerUser(app, { name, email, password = 'Password123!' }) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password });

  return res.body;
}

module.exports = {
  pool,
  resetDatabase,
  registerUser,
  closePool,
};
