const request = require('supertest');
const { resetDatabase, registerUser, closePool } = require('./setup');
const app = require('../src/app');

const TEST_DATE = '2026-10-15';

let tokenA;
let tokenB;

beforeEach(async () => {
  await resetDatabase();
  const userA = await registerUser(app, { name: 'User A', email: 'a@example.com' });
  const userB = await registerUser(app, { name: 'User B', email: 'b@example.com' });
  tokenA = userA.token;
  tokenB = userB.token;
});

afterAll(async () => {
  await closePool();
});

describe('Readings API validation', () => {
  test('Rule 1: requires glucose value', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: TEST_DATE, slot: 'Morning (fasting)', value: '' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Please enter a glucose value.');
  });

  test('Rule 2: value must be a whole number between 40 and 600', async () => {
    for (const badValue of [39, 601, 120.5, 'abc']) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ reading_date: TEST_DATE, slot: 'Morning (fasting)', value: badValue });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
    }
  });

  test('Rule 3: rejects duplicate slot on the same date', async () => {
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: TEST_DATE, slot: 'After lunch', value: 145 });

    const dup = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: TEST_DATE, slot: 'After lunch', value: 150 });

    expect(dup.status).toBe(409);
    expect(dup.body.error).toBe('You already have an After lunch reading for this date.');
  });

  test('Rule 4: enforces maximum of 4 readings per day', async () => {
    const slots = [
      'Morning (fasting)',
      'After breakfast',
      'After lunch',
      'After dinner',
    ];

    for (const slot of slots) {
      const created = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ reading_date: TEST_DATE, slot, value: 110 });
      expect(created.status).toBe(201);
    }

    const fifth = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: TEST_DATE, slot: 'After lunch', value: 120 });

    expect(fifth.status).toBe(409);
    expect(fifth.body.error).toBe('You can add only 4 readings per day.');
  });

  test('Rule 5: rejects future dates', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: '2099-01-01', slot: 'Morning (fasting)', value: 95 });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Date cannot be in the future.');
  });
});

describe('Readings API CRUD & ownership isolation', () => {
  test('supports create, update, and delete for owner while isolating other users', async () => {
    const created = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: TEST_DATE, slot: 'Morning (fasting)', value: 95 });
    expect(created.status).toBe(201);
    const id = created.body.reading.id;

    // User B cannot list, view, edit, or delete User A's reading
    const listB = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(listB.status).toBe(200);
    expect(listB.body.readings).toHaveLength(0);

    const getB = await request(app)
      .get(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(getB.status).toBe(404);

    const putB = await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ reading_date: TEST_DATE, slot: 'Morning (fasting)', value: 200 });
    expect(putB.status).toBe(404);

    const delB = await request(app)
      .delete(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(delB.status).toBe(404);

    // Owner (User A) can update and delete
    const updated = await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ reading_date: TEST_DATE, slot: 'Morning (fasting)', value: 102 });
    expect(updated.status).toBe(200);
    expect(updated.body.reading.value).toBe(102);

    const deleted = await request(app)
      .delete(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(deleted.status).toBe(200);
    expect(deleted.body.deletedId).toBe(id);
  });

  test('supports pagination with page and limit query params', async () => {
    const dates = ['2026-10-10', '2026-10-11', '2026-10-12'];
    for (const date of dates) {
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ reading_date: date, slot: 'Morning (fasting)', value: 100 });
    }

    const page1 = await request(app)
      .get('/api/readings?page=1&limit=2')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(page1.status).toBe(200);
    expect(page1.body.readings).toHaveLength(2);
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
    });

    const page2 = await request(app)
      .get('/api/readings?page=2&limit=2')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(page2.status).toBe(200);
    expect(page2.body.readings).toHaveLength(1);
    expect(page2.body.pagination.page).toBe(2);

    const invalidPage = await request(app)
      .get('/api/readings?page=0&limit=20')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(invalidPage.status).toBe(400);
  });
});
