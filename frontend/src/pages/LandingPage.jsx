import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="landing-shell">
      <header className="navbar">
        <div className="navbar-inner">
          <Link to="/" className="brand">
            Sweety
          </Link>
          <div className="landing-nav-actions">
            {user ? (
              <Link to="/dashboard" className="btn btn-primary btn-sm">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm">
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="container landing-main">
        <section className="hero-section">
          <span className="hero-badge">Blood Glucose Tracker</span>
          <h1 className="hero-title">
            Track your daily glucose readings with clarity and ease
          </h1>
          <p className="hero-description">
            Sweety helps you log up to 4 blood glucose readings per day across key
            mealtime slots, validates every entry automatically, and turns your
            history into clear daily and monthly reports.
          </p>
          <div className="hero-actions">
            {user ? (
              <Link to="/dashboard" className="btn btn-primary">
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn btn-primary">
                  Get started — Sign up
                </Link>
                <Link to="/login" className="btn btn-secondary">
                  Log in
                </Link>
              </>
            )}
          </div>
        </section>

        <section className="features-grid" aria-label="Key features">
          <article className="card feature-card">
            <h2 className="feature-title">4 Daily Time Slots</h2>
            <p className="feature-text">
              Log Morning (fasting), After breakfast, After lunch, and After dinner
              readings in mg/dl, with full edit and delete support.
            </p>
          </article>

          <article className="card feature-card">
            <h2 className="feature-title">Smart Validation &amp; Privacy</h2>
            <p className="feature-text">
              Enforces valid ranges (40–600 mg/dl), prevents future dates and
              duplicate slots, and keeps every account&apos;s readings strictly private.
            </p>
          </article>

          <article className="card feature-card">
            <h2 className="feature-title">Daily &amp; Monthly Reports</h2>
            <p className="feature-text">
              Pick any date to view Daily, Month-to-date, and previous full Monthly
              reports with highest, lowest, average, and count.
            </p>
          </article>
        </section>
      </main>

      <footer className="landing-footer">
        <p>Sweety — Simple, private blood glucose tracking.</p>
      </footer>
    </div>
  );
}
