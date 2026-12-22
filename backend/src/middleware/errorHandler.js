const env = require('../config/env');

function notFoundHandler(_req, res) {
  return res.status(404).json({ error: 'Route not found.' });
}

function errorHandler(err, _req, res, _next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload.' });
  }

  // PostgreSQL constraint fallbacks
  if (err.code === '23505') {
    if (err.constraint === 'users_email_key') {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    if (err.constraint === 'readings_user_date_slot_unique') {
      return res.status(409).json({ error: 'A reading for this slot and date already exists.' });
    }
    return res.status(409).json({ error: 'Duplicate record.' });
  }

  if (err.code === '23514') {
    if (err.constraint === 'readings_value_check') {
      return res.status(400).json({ error: 'Value must be between 40 and 600 mg/dl.' });
    }
    if (err.constraint === 'readings_slot_check') {
      return res.status(400).json({ error: 'Please select a valid time slot.' });
    }
    return res.status(400).json({ error: 'Validation failed.' });
  }

  if (err.code === '22P02') {
    return res.status(400).json({ error: 'Invalid input format.' });
  }

  if (env.nodeEnv !== 'test') {
    console.error('Unhandled error:', err);
  }

  return res.status(err.status || 500).json({
    error: err.status && err.status < 500 ? err.message : 'Internal server error.',
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
