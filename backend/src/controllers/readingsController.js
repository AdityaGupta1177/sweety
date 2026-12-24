const { query } = require('../config/db');
const {
  MAX_READINGS_PER_DAY,
  SLOT_ORDER_SQL,
  duplicateSlotMessage,
} = require('../constants/slots');
const { isValidDateString } = require('../utils/dates');
const { validateReadingInput, parsePositiveIntId } = require('../utils/validation');

function formatReading(row) {
  return {
    id: Number(row.id),
    user_id: Number(row.user_id),
    reading_date: row.reading_date,
    slot: row.slot,
    value: Number(row.value),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function listReadings(req, res, next) {
  try {
    const { date, from, to, page: rawPage, limit: rawLimit } = req.query;
    const conditions = ['user_id = $1'];
    const params = [req.user.id];

    const page = rawPage !== undefined ? Number(rawPage) : 1;
    const limit = rawLimit !== undefined ? Number(rawLimit) : 20;

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({ error: 'Invalid page query parameter (must be a positive integer).' });
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      return res.status(400).json({ error: 'Invalid limit query parameter (must be between 1 and 100).' });
    }

    if (date !== undefined) {
      if (!isValidDateString(date)) {
        return res.status(400).json({ error: 'Invalid date query parameter (expected YYYY-MM-DD).' });
      }
      params.push(date);
      conditions.push(`reading_date = $${params.length}`);
    } else {
      if (from !== undefined) {
        if (!isValidDateString(from)) {
          return res.status(400).json({ error: 'Invalid from query parameter (expected YYYY-MM-DD).' });
        }
        params.push(from);
        conditions.push(`reading_date >= $${params.length}`);
      }
      if (to !== undefined) {
        if (!isValidDateString(to)) {
          return res.status(400).json({ error: 'Invalid to query parameter (expected YYYY-MM-DD).' });
        }
        params.push(to);
        conditions.push(`reading_date <= $${params.length}`);
      }
    }

    const whereClause = conditions.join(' AND ');
    const countResult = await query(
      `SELECT COUNT(*)::int AS total FROM readings WHERE ${whereClause}`,
      params
    );
    const total = Number(countResult.rows[0].total) || 0;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const offset = (page - 1) * limit;

    const listParams = [...params, limit, offset];
    const result = await query(
      `SELECT id, user_id, reading_date, slot, value, created_at, updated_at
       FROM readings
       WHERE ${whereClause}
       ORDER BY reading_date DESC, ${SLOT_ORDER_SQL}
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    return res.status(200).json({
      readings: result.rows.map(formatReading),
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function getReadingById(req, res, next) {
  try {
    const readingId = parsePositiveIntId(req.params.id);
    if (!readingId) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const result = await query(
      `SELECT id, user_id, reading_date, slot, value, created_at, updated_at
       FROM readings
       WHERE id = $1 AND user_id = $2`,
      [readingId, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    return res.status(200).json({ reading: formatReading(result.rows[0]) });
  } catch (err) {
    return next(err);
  }
}

async function createReading(req, res, next) {
  try {
    const { error, data } = validateReadingInput(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const existing = await query(
      `SELECT slot
       FROM readings
       WHERE user_id = $1 AND reading_date = $2`,
      [req.user.id, data.reading_date]
    );

    if (existing.rowCount >= MAX_READINGS_PER_DAY) {
      return res.status(409).json({ error: 'You can add only 4 readings per day.' });
    }

    if (existing.rows.some((row) => row.slot === data.slot)) {
      return res.status(409).json({ error: duplicateSlotMessage(data.slot) });
    }

    const result = await query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, reading_date, slot, value, created_at, updated_at`,
      [req.user.id, data.reading_date, data.slot, data.value]
    );

    return res.status(201).json({ reading: formatReading(result.rows[0]) });
  } catch (err) {
    return next(err);
  }
}

async function updateReading(req, res, next) {
  try {
    const readingId = parsePositiveIntId(req.params.id);
    if (!readingId) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const { error, data } = validateReadingInput(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const current = await query(
      `SELECT id
       FROM readings
       WHERE id = $1 AND user_id = $2`,
      [readingId, req.user.id]
    );

    if (current.rowCount === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    const sameDayOtherReadings = await query(
      `SELECT slot
       FROM readings
       WHERE user_id = $1 AND reading_date = $2 AND id <> $3`,
      [req.user.id, data.reading_date, readingId]
    );

    if (sameDayOtherReadings.rowCount >= MAX_READINGS_PER_DAY) {
      return res.status(409).json({ error: 'You can add only 4 readings per day.' });
    }

    if (sameDayOtherReadings.rows.some((row) => row.slot === data.slot)) {
      return res.status(409).json({ error: duplicateSlotMessage(data.slot) });
    }

    const updated = await query(
      `UPDATE readings
       SET reading_date = $1,
           slot = $2,
           value = $3,
           updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, user_id, reading_date, slot, value, created_at, updated_at`,
      [data.reading_date, data.slot, data.value, readingId, req.user.id]
    );

    return res.status(200).json({ reading: formatReading(updated.rows[0]) });
  } catch (err) {
    return next(err);
  }
}

async function deleteReading(req, res, next) {
  try {
    const readingId = parsePositiveIntId(req.params.id);
    if (!readingId) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const deleted = await query(
      `DELETE FROM readings
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [readingId, req.user.id]
    );

    if (deleted.rowCount === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    return res.status(200).json({ deletedId: Number(deleted.rows[0].id) });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listReadings,
  getReadingById,
  createReading,
  updateReading,
  deleteReading,
};
