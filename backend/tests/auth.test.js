const request = require('supertest');
const { pool, resetDatabase, closePool } = require('./setup');
const app = require('../src/app');

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await closePool();
});

describe('Auth API', () => {
  test('registers a user with a bcrypt-hashed password and returns a JWT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password123!',
      });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toEqual({
      id: expect.any(Number),
      name: 'Alice',
      email: 'alice@example.com',
    });
    expect(res.body.user.password_hash).toBeUndefined();

    const dbUser = await pool.query(
      'SELECT password_hash FROM users WHERE email = $1',
      ['alice@example.com']
    );
    expect(dbUser.rows[0].password_hash).not.toBe('Password123!');
    expect(dbUser.rows[0].password_hash).toMatch(/^\$2[ab]\$/);
  });

  test('rejects duplicate email registration with 409', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice 2',
      email: 'ALICE@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(409);
  });

  test('logs in with valid credentials and rejects wrong password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password123!',
    });

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'wrong-password',
    });
    expect(badRes.status).toBe(401);

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'Password123!',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.token).toBeTruthy();
  });

  test('protects /api/auth/me with JWT middleware', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Carol',
      email: 'carol@example.com',
      password: 'Password123!',
    });

    const authed = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(authed.status).toBe(200);
    expect(authed.body.user.email).toBe('carol@example.com');
  });
});
