-- Sweety - Initial database schema
-- Enforces data integrity at the database level in addition to API validation.

CREATE TABLE IF NOT EXISTS users (
  id            BIGSERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS readings (
  id            BIGSERIAL PRIMARY KEY,
  user_id       BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reading_date  DATE NOT NULL,
  slot          VARCHAR(32) NOT NULL,
  value         INTEGER NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT readings_slot_check CHECK (
    slot IN (
      'Morning (fasting)',
      'After breakfast',
      'After lunch',
      'After dinner'
    )
  ),
  CONSTRAINT readings_value_check CHECK (value BETWEEN 40 AND 600),
  -- Only one reading per slot per day per user (also caps readings at 4/day)
  CONSTRAINT readings_user_date_slot_unique UNIQUE (user_id, reading_date, slot)
);

-- Fast lookups for a user's readings by date or date range (lists & reports)
CREATE INDEX IF NOT EXISTS idx_readings_user_date
  ON readings (user_id, reading_date DESC);
