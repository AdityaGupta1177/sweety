import { useEffect, useState } from 'react';
import { getLocalTodayString, READING_SLOTS } from '../utils/dates';

export default function ReadingForm({ editingReading, onSave, onCancelEdit }) {
  const [readingDate, setReadingDate] = useState(getLocalTodayString());
  const [slot, setSlot] = useState(READING_SLOTS[0]);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingReading) {
      setReadingDate(editingReading.reading_date);
      setSlot(editingReading.slot);
      setValue(String(editingReading.value));
      setError('');
    } else {
      setReadingDate(getLocalTodayString());
      setSlot(READING_SLOTS[0]);
      setValue('');
      setError('');
    }
  }, [editingReading]);

  function validateClientSide() {
    if (value.trim() === '') {
      return 'Please enter a glucose value.';
    }

    const numeric = Number(value);
    if (!Number.isInteger(numeric) || numeric < 40 || numeric > 600) {
      return 'Value must be between 40 and 600 mg/dl.';
    }

    if (!readingDate) {
      return 'Please enter a valid date (YYYY-MM-DD).';
    }

    if (readingDate > getLocalTodayString()) {
      return 'Date cannot be in the future.';
    }

    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const validationError = validateClientSide();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        reading_date: readingDate,
        slot,
        value: Number(value),
      });
      if (!editingReading) {
        setValue('');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card">
      <h2 className="section-title">
        {editingReading ? 'Edit reading' : 'Add a reading'}
      </h2>
      <p className="section-subtitle">
        Record up to 4 readings per day (40–600 mg/dl).
      </p>

      <form className="form-stack" onSubmit={handleSubmit} noValidate>
        {error && (
          <div className="alert-error" role="alert">
            {error}
          </div>
        )}

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="reading-date">Date</label>
            <input
              id="reading-date"
              type="date"
              value={readingDate}
              max={getLocalTodayString()}
              onChange={(e) => setReadingDate(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="reading-slot">Time slot</label>
            <select
              id="reading-slot"
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
            >
              {READING_SLOTS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="reading-value">Glucose (mg/dl)</label>
            <input
              id="reading-value"
              type="number"
              inputMode="numeric"
              min="40"
              max="600"
              step="1"
              placeholder="e.g. 110"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? 'Saving...'
              : editingReading
                ? 'Update reading'
                : 'Add reading'}
          </button>

          {editingReading && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onCancelEdit}
              disabled={submitting}
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
