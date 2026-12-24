import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

function DashboardPlaceholder() {
  return (
    <div className="card">
      <h1 className="page-title">Dashboard</h1>
      <p className="page-subtitle">
        Readings CRUD UI will be added in Milestone 7.
      </p>
    </div>
  );
}

function ReportsPlaceholder() {
  return (
    <div className="card">
      <h1 className="page-title">Reports</h1>
      <p className="page-subtitle">
        Daily, Month-to-date, and Monthly reports UI will be added in Milestone 7.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<DashboardPlaceholder />} />
            <Route path="/reports" element={<ReportsPlaceholder />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
