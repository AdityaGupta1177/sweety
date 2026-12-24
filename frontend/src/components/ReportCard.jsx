import { formatDateRange } from '../utils/dates';

export default function ReportCard({ report }) {
  const hasData = report.count > 0;

  return (
    <section className="card report-card">
      <div className="report-header">
        <h2 className="section-title">{report.label}</h2>
        <span className="report-range">
          {formatDateRange(report.startDate, report.endDate)}
        </span>
      </div>

      {!hasData ? (
        <div className="empty-state compact">
          <p className="empty-title">No readings for this period</p>
          <p className="empty-text">
            Add readings in this date range to see your summary statistics.
          </p>
        </div>
      ) : (
        <div className="stats-grid">
          <div className="stat-box">
            <span className="stat-label">Highest</span>
            <span className="stat-value">
              {report.highest} <small>mg/dl</small>
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Lowest</span>
            <span className="stat-value">
              {report.lowest} <small>mg/dl</small>
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Average</span>
            <span className="stat-value">
              {Number(report.average).toFixed(1)} <small>mg/dl</small>
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Readings</span>
            <span className="stat-value">{report.count}</span>
          </div>
        </div>
      )}
    </section>
  );
}
