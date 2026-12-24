import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ReportCard from '../components/ReportCard';
import { formatDisplayDate, getLocalTodayString } from '../utils/dates';

export default function ReportsPage() {
  const { token } = useAuth();
  const [selectedDate, setSelectedDate] = useState(getLocalTodayString());
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadReports() {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest(`/reports?date=${selectedDate}`, { token });
        if (active) {
          setReports(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (selectedDate) {
      loadReports();
    }

    return () => {
      active = false;
    };
  }, [selectedDate, token]);

  return (
    <div className="stack-lg">
      <div className="reports-top">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-subtitle">
            View Daily, Month-to-date, and previous full Monthly summaries.
          </p>
        </div>

        <div className="form-group date-picker-group">
          <label htmlFor="report-date">Select date</label>
          <input
            id="report-date"
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="card center-state">Loading reports...</div>
      ) : (
        reports && (
          <>
            <div className="reports-grid">
              <ReportCard report={reports.daily} />
              <ReportCard report={reports.monthToDate} />
              <ReportCard report={reports.monthly} />
            </div>

            <section className="card">
              <div className="list-header">
                <h2 className="section-title">
                  Daily readings — {formatDisplayDate(reports.selectedDate)}
                </h2>
                <span className="muted-text">
                  {reports.daily.readings.length} recorded
                </span>
              </div>

              {reports.daily.readings.length === 0 ? (
                <div className="empty-state compact">
                  <p className="empty-title">No readings on this date</p>
                  <p className="empty-text">
                    Choose another date or add a reading from your Dashboard.
                  </p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Time slot</th>
                        <th>Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reports.daily.readings.map((reading) => (
                        <tr key={reading.id}>
                          <td>{reading.slot}</td>
                          <td>
                            <span className="value-pill">{reading.value} mg/dl</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )
      )}
    </div>
  );
}
