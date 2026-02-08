/**
 * Scalable Real-Time Data Processing API
 * Custom rate limiter, validation middleware, secure REST API
 */

const express = require('express');
const RateLimiter = require('./middleware/rateLimiter');
const dataRoutes = require('./routes/data');
const db = require('./database/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Security: Limit request body size (prevent payload bombs)
app.use(express.json({ limit: '256kb' }));

// Security: Sanitize - reject non-JSON on POST/PUT
app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.headers['content-type']) {
    if (!req.headers['content-type'].includes('application/json')) {
      return res.status(415).json({
        error: 'Unsupported Media Type',
        message: 'Content-Type must be application/json'
      });
    }
  }
  next();
});

// Custom rate limiter - 200 requests per minute per IP
const rateLimiter = new RateLimiter({
  windowMs: 60000,
  maxRequests: 200,
  cleanupInterval: 60000
});
app.use(rateLimiter.middleware());

// CORS for frontend
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// API routes
app.use('/api', dataRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found', path: req.path });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// Initialize DB and start
db.initDatabase();

app.listen(PORT, () => {
  console.log(`Data API running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  rateLimiter.destroy();
  db.closeDatabase();
  process.exit(0);
});
