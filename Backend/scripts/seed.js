/**
 * Seed script - Populates database with sample data for testing
 */

const path = require('path');
const db = require('../database/db');

const METRICS = ['cpu_usage', 'memory_usage', 'latency_ms', 'throughput', 'error_rate'];
const SOURCES = ['server-01', 'server-02', 'server-03', 'api-gateway', 'cache-node'];

function generateRecord(i) {
  return {
    timestamp: Date.now() - Math.random() * 86400000,
    value: Math.round((Math.random() * 100 + Math.random() * 50) * 100) / 100,
    metric: METRICS[Math.floor(Math.random() * METRICS.length)],
    source: SOURCES[Math.floor(Math.random() * SOURCES.length)],
    tags: { region: 'us-east', env: 'prod' }
  };
}

db.initDatabase();
const count = 5000;
const batchSize = 100;
let total = 0;

for (let i = 0; i < count; i += batchSize) {
  const batch = Array.from({ length: Math.min(batchSize, count - i) }, (_, j) => generateRecord(i + j));
  total += db.insertBatch(batch);
}

console.log(`Seeded ${total} records.`);
