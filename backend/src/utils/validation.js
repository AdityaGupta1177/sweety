const {
  VALID_SLOTS,
  MIN_GLUCOSE_VALUE,
  MAX_GLUCOSE_VALUE,
} = require('../constants/slots');
const { isValidDateString, isFutureDate } = require('./dates');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegisterInput(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name) {
    return { error: 'Please enter your name.' };
  }
  if (name.length > 100) {
    return { error: 'Name must be fewer than 100 characters.' };
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (!password || password.length < 6) {
    return { error: 'Password must be at least 6 characters long.' };
  }

  return {
    error: null,
    data: { name, email, password },
  };
}

function validateLoginInput(body = {}) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !EMAIL_REGEX.test(email)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (!password) {
    return { error: 'Please enter your password.' };
  }

  return {
    error: null,
    data: { email, password },
  };
}

function validateReadingInput(body = {}) {
  const rawValue = body.value;
  const isMissingValue =
    rawValue === undefined ||
    rawValue === null ||
    (typeof rawValue === 'string' && rawValue.trim() === '');

  if (isMissingValue) {
    return { error: 'Please enter a glucose value.' };
  }

  if (typeof rawValue === 'boolean' || Array.isArray(rawValue)) {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }

  const numericValue = Number(rawValue);
  if (
    !Number.isInteger(numericValue) ||
    numericValue < MIN_GLUCOSE_VALUE ||
    numericValue > MAX_GLUCOSE_VALUE
  ) {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }

  const readingDate = typeof body.reading_date === 'string' ? body.reading_date.trim() : '';
  if (!isValidDateString(readingDate)) {
    return { error: 'Please enter a valid date (YYYY-MM-DD).' };
  }

  if (isFutureDate(readingDate)) {
    return { error: 'Date cannot be in the future.' };
  }

  const slot = typeof body.slot === 'string' ? body.slot.trim() : '';
  if (!VALID_SLOTS.includes(slot)) {
    return { error: 'Please select a valid time slot.' };
  }

  return {
    error: null,
    data: {
      reading_date: readingDate,
      slot,
      value: numericValue,
    },
  };
}

function parsePositiveIntId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

module.exports = {
  validateRegisterInput,
  validateLoginInput,
  validateReadingInput,
  parsePositiveIntId,
};
