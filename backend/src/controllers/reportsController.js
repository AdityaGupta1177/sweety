const { query } = require('../config/db');
const { SLOT_ORDER_SQL } = require('../constants/slots');
const {
  isValidDateString,
  getTodayDateString,
  getReportRanges,
} = require('../utils/dates');

async function fetchSummaryStats(userId, startDate, endDate) {
  const result = await query(
    `SELECT
       COUNT(*)::int AS count,
       MAX(value) AS highest,
       MIN(value) AS lowest,
       ROUND(AVG(value)::numeric, 1) AS average
     FROM readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3`,
    [userId, startDate, endDate]
  );

  const row = result.rows[0];
  const count = Number(row.count) || 0;

  return {
    count,
    highest: count > 0 ? Number(row.highest) : null,
    lowest: count > 0 ? Number(row.lowest) : null,
    average: count > 0 ? Number(row.average) : null,
  };
}

async function fetchDailyReadings(userId, date) {
  const result = await query(
    `SELECT id, user_id, reading_date, slot, value, created_at, updated_at
     FROM readings
     WHERE user_id = $1 AND reading_date = $2
     ORDER BY ${SLOT_ORDER_SQL}`,
    [userId, date]
  );

  return result.rows.map((row) => ({
    id: Number(row.id),
    user_id: Number(row.user_id),
    reading_date: row.reading_date,
    slot: row.slot,
    value: Number(row.value),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }));
}

async function getReports(req, res, next) {
  try {
    const selectedDate =
      req.query.date !== undefined
        ? String(req.query.date).trim()
        : getTodayDateString();

    if (!isValidDateString(selectedDate)) {
      return res
        .status(400)
        .json({ error: 'Please enter a valid date (YYYY-MM-DD).' });
    }

    const ranges = getReportRanges(selectedDate);
    const userId = req.user.id;

    const [dailyStats, mtdStats, monthlyStats, dailyReadings] = await Promise.all([
      fetchSummaryStats(userId, ranges.daily.startDate, ranges.daily.endDate),
      fetchSummaryStats(userId, ranges.monthToDate.startDate, ranges.monthToDate.endDate),
      fetchSummaryStats(userId, ranges.monthly.startDate, ranges.monthly.endDate),
      fetchDailyReadings(userId, selectedDate),
    ]);

    return res.status(200).json({
      selectedDate,
      daily: {
        label: 'Daily',
        ...ranges.daily,
        ...dailyStats,
        readings: dailyReadings,
      },
      monthToDate: {
        label: 'Month-to-date',
        ...ranges.monthToDate,
        ...mtdStats,
      },
      monthly: {
        label: 'Monthly',
        ...ranges.monthly,
        ...monthlyStats,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getReports };
