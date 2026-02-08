# Real-Time Data Processing System

A scalable high-frequency data monitoring system with React frontend, Node.js backend, and SQLite database.

## Architecture

- **Frontend**: React + Vite with virtualized list (@tanstack/react-virtual), 5,000+ records, useMemo/useCallback/React.memo optimizations
- **Backend**: Express.js with custom rate limiter and validation middleware (no third-party rate-limit libraries)
- **Database**: SQLite (better-sqlite3) with optimized schema, indexes for fast queries

## Quick Start

### Backend

```bash
cd Backend
npm install
npm start
```

Runs on http://localhost:3000

### Frontend

```bash
cd Frontend/frontend
npm install
npm run dev
```

Runs on http://localhost:5173 (proxies /api to backend)

### Seed Database (optional)

```bash
cd Backend
node scripts/seed.js
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/ingest | Batch ingest (max 100 records/request) |
| GET | /api/records | Get records (filter: metric, source, startTime, endTime) |
| GET | /api/stats | Aggregated statistics |

## Features

- **Custom Rate Limiter**: Sliding window, 200 req/min per IP, memory-efficient cleanup
- **Custom Validation**: Schema validation without libraries; handles invalid payloads
- **Virtualized List**: Renders only visible rows for 10K+ records without lag
- **Real-time Simulation**: Stream 50 records every 100ms for testing
