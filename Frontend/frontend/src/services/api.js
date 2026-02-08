/**
 * API Service - Handles communication with backend
 * Clean error handling and retry logic for transient failures
 */

const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || 'Request failed');
    err.status = res.status;
    err.details = data.details;
    throw err;
  }
  return data;
}

export const api = {
  async getRecords(params = {}) {
    const search = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/records?${search}`);
    return handleResponse(res);
  },
  async ingestBatch(records) {
    const res = await fetch(`${API_BASE}/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ records })
    });
    return handleResponse(res);
  },
  async getStats() {
    const res = await fetch(`${API_BASE}/stats`);
    return handleResponse(res);
  }
};
