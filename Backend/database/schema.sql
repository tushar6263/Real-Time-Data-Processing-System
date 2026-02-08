-- Optimized schema for high-frequency data records
-- Designed for PostgreSQL/SQLite compatibility with strong integrity

-- Main data records table with partitioning-friendly design
CREATE TABLE IF NOT EXISTS data_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    record_id TEXT UNIQUE,
    timestamp INTEGER NOT NULL,
    value REAL NOT NULL,
    metric TEXT NOT NULL,
    source TEXT NOT NULL,
    tags TEXT, -- JSON string for flexibility
    created_at INTEGER DEFAULT (strftime('%s', 'now') * 1000)
);

-- Indexes for high query performance
CREATE INDEX IF NOT EXISTS idx_records_timestamp ON data_records(timestamp);
CREATE INDEX IF NOT EXISTS idx_records_metric ON data_records(metric);
CREATE INDEX IF NOT EXISTS idx_records_source ON data_records(source);
CREATE INDEX IF NOT EXISTS idx_records_metric_timestamp ON data_records(metric, timestamp);
CREATE INDEX IF NOT EXISTS idx_records_created_at ON data_records(created_at);

-- Composite index for common query patterns (time-range + metric)
CREATE INDEX IF NOT EXISTS idx_records_query_optimized ON data_records(timestamp DESC, metric);

-- Summary/stats table for aggregated metrics (optional - for dashboard stats)
CREATE TABLE IF NOT EXISTS record_stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    metric TEXT NOT NULL,
    period_start INTEGER NOT NULL,
    period_end INTEGER NOT NULL,
    count INTEGER NOT NULL,
    sum_value REAL NOT NULL,
    avg_value REAL NOT NULL,
    min_value REAL NOT NULL,
    max_value REAL NOT NULL,
    UNIQUE(metric, period_start)
);

CREATE INDEX IF NOT EXISTS idx_stats_metric_period ON record_stats(metric, period_start);
