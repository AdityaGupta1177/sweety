const env = require('../config/env');

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

function getTodayDateString(timeZone = env.appTimezone) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function isFutureDate(dateStr, todayStr = getTodayDateString()) {
  return dateStr > todayStr;
}

function pad2(num) {
  return String(num).padStart(2, '0');
}

function getReportRanges(selectedDate) {
  const [year, month] = selectedDate.split('-').map(Number);

  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevLastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

  return {
    daily: {
      startDate: selectedDate,
      endDate: selectedDate,
    },
    monthToDate: {
      startDate: `${year}-${pad2(month)}-01`,
      endDate: selectedDate,
    },
    monthly: {
      startDate: `${prevYear}-${pad2(prevMonth)}-01`,
      endDate: `${prevYear}-${pad2(prevMonth)}-${pad2(prevLastDay)}`,
    },
  };
}

module.exports = {
  isValidDateString,
  getTodayDateString,
  isFutureDate,
  getReportRanges,
};
