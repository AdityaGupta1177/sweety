import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import ReadingForm from '../components/ReadingForm';
import ReadingList from '../components/ReadingList';

export default function DashboardPage() {
  const { token } = useAuth();
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editingReading, setEditingReading] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadReadings = useCallback(async () => {
    setError('');
    try {
      const data = await apiRequest('/readings', { token });
      setReadings(data.readings);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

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
    } else {
      await apiRequest('/readings', {
        method: 'POST',
        body: payload,
        token,
      });
      setNotice('Reading added successfully.');
    }
    await loadReadings();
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
      await loadReadings();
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
          <span className="muted-text">{readings.length} total</span>
        </div>

        {loading ? (
          <div className="center-state">Loading readings...</div>
        ) : (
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
        )}
      </section>
    </div>
  );
}
