const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { query } = require('../config/db');
const { validateRegisterInput, validateLoginInput } = require('../utils/validation');

const SALT_ROUNDS = 10;

function signToken(user) {
  return jwt.sign(
    {
      email: user.email,
      name: user.name,
    },
    env.jwtSecret,
    {
      subject: String(user.id),
      expiresIn: env.jwtExpiresIn,
    }
  );
}

function formatUser(row) {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
  };
}

async function register(req, res, next) {
  try {
    const { error, data } = validateRegisterInput(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const existing = await query('SELECT id FROM users WHERE email = $1', [data.email]);
    if (existing.rowCount > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
    const result = await query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email`,
      [data.name, data.email, passwordHash]
    );

    const user = formatUser(result.rows[0]);
    const token = signToken(user);

    return res.status(201).json({ token, user });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { error, data } = validateLoginInput(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const result = await query(
      'SELECT id, name, email, password_hash FROM users WHERE email = $1',
      [data.email]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const row = result.rows[0];
    const passwordMatches = await bcrypt.compare(data.password, row.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = formatUser(row);
    const token = signToken(user);

    return res.status(200).json({ token, user });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const result = await query('SELECT id, name, email FROM users WHERE id = $1', [
      req.user.id,
    ]);

    if (result.rowCount === 0) {
      return res.status(401).json({ error: 'User not found.' });
    }

    return res.status(200).json({ user: formatUser(result.rows[0]) });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login,
  me,
};
