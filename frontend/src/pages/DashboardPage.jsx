import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ReadingForm from '../components/ReadingForm';
import ReadingList from '../components/ReadingList';

export default function DashboardPage() {
  const { token } = useAuth();
  const [readings, setReadings] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingReading, setEditingReading] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadReadings = useCallback(async (targetPage = page) => {
    setError('');
    try {
      const data = await apiRequest(`/readings?page=${targetPage}&limit=20`, { token });
      setReadings(data.readings);
      if (data.pagination) {
        setPagination(data.pagination);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token, page]);

  useEffect(() => {
    loadReadings(page);
  }, [loadReadings, page]);

  async function handleSave(payload) {
    setNotice('');
    if (editingReading) {
      await apiRequest(`/readings/${editingReading.id}`, {
        method: 'PUT',
        body: payload,
        token,
      });
      setEditingReading(null);
      setNotice('Reading updated successfully.');
      await loadReadings(page);
    } else {
      await apiRequest('/readings', {
        method: 'POST',
        body: payload,
        token,
      });
      setNotice('Reading added successfully.');
      setPage(1);
      await loadReadings(1);
    }
  }

  async function handleDelete(reading) {
    setError('');
    setNotice('');
    setDeletingId(reading.id);
    try {
      await apiRequest(`/readings/${reading.id}`, {
        method: 'DELETE',
        token,
      });
      if (editingReading?.id === reading.id) {
        setEditingReading(null);
      }
      setNotice('Reading deleted.');
      const nextPage = readings.length === 1 && page > 1 ? page - 1 : page;
      setPage(nextPage);
      await loadReadings(nextPage);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="stack-lg">
      <div>
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">
          Add, edit, and manage your daily blood glucose readings.
        </p>
      </div>

      {notice && (
        <div className="alert-success" role="status">
          {notice}
        </div>
      )}

      {error && (
        <div className="alert-error" role="alert">
          {error}
        </div>
      )}

      <ReadingForm
        editingReading={editingReading}
        onSave={handleSave}
        onCancelEdit={() => setEditingReading(null)}
      />

      <section className="card">
        <div className="list-header">
          <h2 className="section-title">Your readings</h2>
          <span className="muted-text">{pagination.total} total</span>
        </div>

        {loading ? (
          <div className="center-state">Loading readings...</div>
        ) : (
          <>
            <ReadingList
              readings={readings}
              onEdit={(reading) => {
                setNotice('');
                setEditingReading(reading);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onDelete={handleDelete}
              deletingId={deletingId}
            />

            {pagination.totalPages > 1 && (
              <div className="pagination">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                >
                  Previous
                </button>
                <span className="muted-text">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  disabled={page >= pagination.totalPages}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
