const request = require('supertest');
const { resetDatabase, registerUser, closePool } = require('./setup');
const app = require('../src/app');

let token;

beforeEach(async () => {
  await resetDatabase();
  const user = await registerUser(app, { name: 'Reporter', email: 'rep@example.com' });
  token = user.token;
});

afterAll(async () => {
  await closePool();
});

async function addReading(reading_date, slot, value) {
  return request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send({ reading_date, slot, value });
}

describe('Reports API', () => {
  test('returns Daily (with list), Month-to-date, and Monthly stats rounded to 1 decimal', async () => {
    // Previous month (Sep 2026)
    await addReading('2026-09-05', 'Morning (fasting)', 90);
    await addReading('2026-09-20', 'After lunch', 150);

    // Earlier in Oct 2026
    await addReading('2026-10-01', 'Morning (fasting)', 100);

    // Selected date (15 Oct 2026): avg = (95 + 140 + 139) / 3 = 124.666... -> 124.7
    await addReading('2026-10-15', 'After dinner', 139);
    await addReading('2026-10-15', 'Morning (fasting)', 95);
    await addReading('2026-10-15', 'After lunch', 140);

    const res = await request(app)
      .get('/api/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.daily).toMatchObject({
      startDate: '2026-10-15',
      endDate: '2026-10-15',
      count: 3,
      highest: 140,
      lowest: 95,
      average: 124.7,
    });
    expect(res.body.daily.readings.map((r) => r.slot)).toEqual([
      'Morning (fasting)',
      'After lunch',
      'After dinner',
    ]);

    expect(res.body.monthToDate).toMatchObject({
      startDate: '2026-10-01',
      endDate: '2026-10-15',
      count: 4,
      highest: 140,
      lowest: 95,
      average: 118.5,
    });

    expect(res.body.monthly).toMatchObject({
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      count: 2,
      highest: 150,
      lowest: 90,
      average: 120,
    });
  });

  test('handles January wrap-around and empty state cleanly', async () => {
    await addReading('2025-12-31', 'Morning (fasting)', 105);

    const res = await request(app)
      .get('/api/reports?date=2026-01-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.daily).toMatchObject({
      startDate: '2026-01-15',
      endDate: '2026-01-15',
      count: 0,
      highest: null,
      lowest: null,
      average: null,
      readings: [],
    });
    expect(res.body.monthly).toMatchObject({
      startDate: '2025-12-01',
      endDate: '2025-12-31',
      count: 1,
      highest: 105,
      lowest: 105,
      average: 105,
    });
  });
});
