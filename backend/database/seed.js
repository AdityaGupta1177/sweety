const bcrypt = require('bcrypt');
const { pool, closePool } = require('../src/config/db');
const { runMigrations } = require('./migrate');
const { getTodayDateString } = require('../src/utils/dates');

const DEMO_USER = {
  name: 'Demo Patient',
  email: 'demo@sweety.app',
  password: 'Password123!',
};

function pad2(num) {
  return String(num).padStart(2, '0');
}

function buildSampleReadings(todayStr) {
  const [year, month, day] = todayStr.split('-').map(Number);
  const readings = [];

  // Today: 3 readings (leaves After dinner open to test adding a 4th)
  readings.push(
    { date: todayStr, slot: 'Morning (fasting)', value: 96 },
    { date: todayStr, slot: 'After breakfast', value: 138 },
    { date: todayStr, slot: 'After lunch', value: 152 }
  );

  // Earlier days in current month (never in the future)
  const currentMonthSamples = [
    { dayOffset: 1, slot: 'Morning (fasting)', value: 102 },
    { dayOffset: 1, slot: 'After dinner', value: 144 },
    { dayOffset: 3, slot: 'Morning (fasting)', value: 91 },
    { dayOffset: 3, slot: 'After breakfast', value: 134 },
    { dayOffset: 3, slot: 'After lunch', value: 148 },
    { dayOffset: 3, slot: 'After dinner', value: 129 },
  ];

  for (const sample of currentMonthSamples) {
    const targetDay = day - sample.dayOffset;
    if (targetDay >= 1) {
      readings.push({
        date: `${year}-${pad2(month)}-${pad2(targetDay)}`,
        slot: sample.slot,
        value: sample.value,
      });
    }
  }

  // Previous calendar month samples (populates Monthly report)
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevMonthPrefix = `${prevYear}-${pad2(prevMonth)}`;

  const prevMonthSamples = [
    { d: 2, slot: 'Morning (fasting)', value: 108 },
    { d: 2, slot: 'After lunch', value: 164 },
    { d: 6, slot: 'Morning (fasting)', value: 94 },
    { d: 6, slot: 'After breakfast', value: 131 },
    { d: 11, slot: 'After lunch', value: 175 },
    { d: 11, slot: 'After dinner', value: 141 },
    { d: 16, slot: 'Morning (fasting)', value: 89 },
    { d: 16, slot: 'After breakfast', value: 126 },
    { d: 21, slot: 'After lunch', value: 158 },
    { d: 25, slot: 'Morning (fasting)', value: 99 },
    { d: 25, slot: 'After dinner', value: 136 },
  ];

  for (const sample of prevMonthSamples) {
    readings.push({
      date: `${prevMonthPrefix}-${pad2(sample.d)}`,
      slot: sample.slot,
      value: sample.value,
    });
  }

  return readings;
}

async function seed() {
  await runMigrations(pool);

  const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);

  await pool.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING`,
    [DEMO_USER.name, DEMO_USER.email, passwordHash]
  );

  const userRes = await pool.query(
    'SELECT id, name, email FROM users WHERE email = $1',
    [DEMO_USER.email]
  );
  const user = userRes.rows[0];

  const todayStr = getTodayDateString();
  const sampleReadings = buildSampleReadings(todayStr);

  let insertedCount = 0;
  for (const item of sampleReadings) {
    const res = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
      [user.id, item.date, item.slot, item.value]
    );
    insertedCount += res.rowCount;
  }

  console.log('Seed complete.');
  console.log(`Demo account: ${DEMO_USER.email} / ${DEMO_USER.password}`);
  console.log(`Inserted ${insertedCount} new sample readings (existing skipped).`);
}

if (require.main === module) {
  seed()
    .then(() => closePool())
    .catch(async (err) => {
      console.error('Seed failed:', err.message);
      await closePool();
      process.exit(1);
    });
}

module.exports = { seed };
