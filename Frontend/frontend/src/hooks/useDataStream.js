/**
 * useDataStream - Simulates high-frequency real-time data stream
 * Optimized with useCallback and batched updates to minimize re-renders
 */

import { useState, useCallback, useRef, useEffect } from 'react';

const METRICS = ['cpu_usage', 'memory_usage', 'latency_ms', 'throughput', 'error_rate'];
const SOURCES = ['server-01', 'server-02', 'server-03', 'api-gateway', 'cache-node'];

function generateRecord(index) {
  return {
    id: `rec_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 9)}`,
    timestamp: Date.now(),
    value: Math.round((Math.random() * 100 + Math.random() * 50) * 100) / 100,
    metric: METRICS[Math.floor(Math.random() * METRICS.length)],
    source: SOURCES[Math.floor(Math.random() * SOURCES.length)],
    tags: { region: 'us-east', env: 'prod' }
  };
}

export function useDataStream(initialCount = 5000, batchSize = 50, intervalMs = 100) {
  const [records, setRecords] = useState(() => {
    return Array.from({ length: initialCount }, (_, i) => generateRecord(i));
  });
  const [isStreaming, setIsStreaming] = useState(false);
  const intervalRef = useRef(null);
  const batchRef = useRef([]);

  const addBatch = useCallback(() => {
    const newRecords = Array.from({ length: batchSize }, (_, i) => 
      generateRecord(Date.now() + i)
    );
    setRecords(prev => {
      const combined = [...newRecords, ...prev];
      return combined.slice(0, 10000);
    });
    batchRef.current = newRecords;
  }, [batchSize]);

  const startStream = useCallback(() => {
    if (intervalRef.current) return;
    setIsStreaming(true);
    intervalRef.current = setInterval(addBatch, intervalMs);
  }, [addBatch, intervalMs]);

  const stopStream = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  const clearRecords = useCallback(() => {
    setRecords([]);
    batchRef.current = [];
  }, []);

  const seedRecords = useCallback((count = 5000) => {
    setRecords(Array.from({ length: count }, (_, i) => generateRecord(i)));
  }, []);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return {
    records,
    isStreaming,
    startStream,
    stopStream,
    addBatch,
    clearRecords,
    seedRecords,
    latestBatch: batchRef.current
  };
}
