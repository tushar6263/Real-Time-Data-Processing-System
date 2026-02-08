/**
 * High-Frequency Data Monitoring Dashboard
 * Optimized with useMemo, useCallback, React.memo for minimal re-renders
 */

import { useState, useCallback, useMemo } from 'react';
import VirtualizedDataList from './VirtualizedDataList';
import { useDataStream } from '../hooks/useDataStream';
import { api } from '../services/api';

function Dashboard() {
  const {
    records,
    isStreaming,
    startStream,
    stopStream,
    clearRecords,
    seedRecords
  } = useDataStream(5000, 50, 100);

  const [viewMode, setViewMode] = useState('local');
  const [dbRecords, setDbRecords] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const displayRecords = useMemo(() => 
    viewMode === 'local' ? records : dbRecords,
    [viewMode, records, dbRecords]
  );

  const fetchDbRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getRecords({ limit: 5000 });
      setDbRecords(data.records || []);
    } catch (err) {
      setError(err.message || 'Failed to fetch');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    setError(null);
    try {
      const data = await api.getStats();
      setStats(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch stats');
    }
  }, []);

  const syncToBackend = useCallback(async () => {
    if (records.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const batchSize = 100;
      const batches = [];
      for (let i = 0; i < Math.min(records.length, 500); i += batchSize) {
        batches.push(records.slice(i, i + batchSize));
      }
      let total = 0;
      for (const batch of batches) {
        const payload = batch.map(r => ({
          timestamp: r.timestamp,
          value: r.value,
          metric: r.metric,
          source: r.source,
          tags: r.tags
        }));
        const res = await api.ingestBatch(payload);
        total += res.inserted || 0;
      }
      setError(null);
      await fetchStats();
      alert(`Synced ${total} records to database`);
    } catch (err) {
      setError(err.message || 'Sync failed');
    } finally {
      setLoading(false);
    }
  }, [records, fetchStats]);

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>Real-Time Data Monitor</h1>
        <p className="subtitle">5,000+ records • Virtualized rendering • High-frequency stream</p>
      </header>

      <div className="controls">
        <div className="control-group">
          <button
            onClick={isStreaming ? stopStream : startStream}
            className={isStreaming ? 'btn danger' : 'btn primary'}
          >
            {isStreaming ? 'Stop Stream' : 'Start Stream'}
          </button>
          <button onClick={() => seedRecords(5000)} className="btn">Seed 5K</button>
          <button onClick={clearRecords} className="btn">Clear</button>
        </div>
        <div className="control-group">
          <button onClick={syncToBackend} disabled={loading || records.length === 0} className="btn">
            Sync to DB
          </button>
          <button onClick={fetchDbRecords} disabled={loading} className="btn">
            Load from DB
          </button>
          <button onClick={fetchStats} className="btn">Stats</button>
          <select value={viewMode} onChange={e => setViewMode(e.target.value)}>
            <option value="local">Local Stream</option>
            <option value="db">Database</option>
          </select>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {stats && (
        <div className="stats-bar">
          <span>Total: {stats.totalRecords}</span>
          {stats.metrics?.map(m => (
            <span key={m.metric}>{m.metric}: {m.count} (avg: {Number(m.avg_value).toFixed(2)})</span>
          ))}
        </div>
      )}

      <div className="table-header">
        <span className="col-id">ID</span>
        <span className="col-time">Time</span>
        <span className="col-metric">Metric</span>
        <span className="col-source">Source</span>
        <span className="col-value">Value</span>
      </div>

      <VirtualizedDataList records={displayRecords} height={520} />

      <footer className="record-count">
        {displayRecords.length.toLocaleString()} records
        {isStreaming && ' • Streaming...'}
      </footer>
    </div>
  );
}

export default Dashboard;
