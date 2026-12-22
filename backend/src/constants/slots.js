const VALID_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

const MIN_GLUCOSE_VALUE = 40;
const MAX_GLUCOSE_VALUE = 600;
const MAX_READINGS_PER_DAY = 4;

const SLOT_ORDER_SQL = `CASE slot
  WHEN 'Morning (fasting)' THEN 1
  WHEN 'After breakfast' THEN 2
  WHEN 'After lunch' THEN 3
  WHEN 'After dinner' THEN 4
  ELSE 5
END`;

function duplicateSlotMessage(slot) {
  const article = /^[aeiou]/i.test(slot) ? 'an' : 'a';
  return `You already have ${article} ${slot} reading for this date.`;
}

module.exports = {
  VALID_SLOTS,
  MIN_GLUCOSE_VALUE,
  MAX_GLUCOSE_VALUE,
  MAX_READINGS_PER_DAY,
  SLOT_ORDER_SQL,
  duplicateSlotMessage,
};
