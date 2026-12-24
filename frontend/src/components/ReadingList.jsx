import { formatDisplayDate } from '../utils/dates';

export default function ReadingList({ readings, onEdit, onDelete, deletingId }) {
  if (readings.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-title">No readings yet</p>
        <p className="empty-text">
          Add your first blood glucose reading using the form above.
        </p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Time slot</th>
            <th>Value</th>
            <th className="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {readings.map((reading) => (
            <tr key={reading.id}>
              <td>{formatDisplayDate(reading.reading_date)}</td>
              <td>{reading.slot}</td>
              <td>
                <span className="value-pill">{reading.value} mg/dl</span>
              </td>
              <td className="col-actions">
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onEdit(reading)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => onDelete(reading)}
                    disabled={deletingId === reading.id}
                  >
                    {deletingId === reading.id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
