/**
 * Database layer - SQLite for portability, schema designed for PostgreSQL compatibility
 * Memory-efficient batch operations and connection pooling ready
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'data.db');
let db = null;

function initDatabase() {
  const dbDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('cache_size = -64000'); // 64MB cache
  db.pragma('temp_store = MEMORY');

  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schema);

  return db;
}

function getDb() {
  if (!db) {
    initDatabase();
  }
  return db;
}

function insertRecord(record) {
  const database = getDb();
  const stmt = database.prepare(`
    INSERT INTO data_records (record_id, timestamp, value, metric, source, tags)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const tagsJson = record.tags ? JSON.stringify(record.tags) : null;
  const recordId = record.id || `rec_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;

  return stmt.run(
    recordId,
    record.timestamp,
    record.value,
    record.metric,
    record.source,
    tagsJson
  );
}

function insertBatch(records) {
  const database = getDb();
  const insert = database.prepare(`
    INSERT OR IGNORE INTO data_records (record_id, timestamp, value, metric, source, tags)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertMany = database.transaction((recs) => {
    for (const record of recs) {
      const tagsJson = record.tags ? JSON.stringify(record.tags) : null;
      const recordId = record.id || `rec_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
      insert.run(recordId, record.timestamp, record.value, record.metric, record.source, tagsJson);
    }
  });

  insertMany(records);
  return records.length;
}

function getRecords(options = {}) {
  const database = getDb();
  const {
    limit = 100,
    offset = 0,
    metric,
    source,
    startTime,
    endTime,
    orderBy = 'timestamp',
    order = 'DESC'
  } = options;

  const validOrders = ['timestamp', 'created_at', 'value', 'metric'];
  const sortColumn = validOrders.includes(orderBy) ? orderBy : 'timestamp';
  const sortDir = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  let query = 'SELECT id, record_id, timestamp, value, metric, source, tags, created_at FROM data_records WHERE 1=1';
  const params = [];

  if (metric) {
    query += ' AND metric = ?';
    params.push(metric);
  }
  if (source) {
    query += ' AND source = ?';
    params.push(source);
  }
  if (startTime !== undefined) {
    query += ' AND timestamp >= ?';
    params.push(startTime);
  }
  if (endTime !== undefined) {
    query += ' AND timestamp <= ?';
    params.push(endTime);
  }

  query += ` ORDER BY ${sortColumn} ${sortDir} LIMIT ? OFFSET ?`;
  params.push(Math.min(limit, 5000), offset);

  const stmt = database.prepare(query);
  const rows = stmt.all(...params);

  return rows.map(row => ({
    ...row,
    tags: row.tags ? JSON.parse(row.tags) : null
  }));
}

function getRecordCount(options = {}) {
  const database = getDb();
  let query = 'SELECT COUNT(*) as count FROM data_records WHERE 1=1';
  const params = [];

  const { metric, source, startTime, endTime } = options;
  if (metric) { query += ' AND metric = ?'; params.push(metric); }
  if (source) { query += ' AND source = ?'; params.push(source); }
  if (startTime !== undefined) { query += ' AND timestamp >= ?'; params.push(startTime); }
  if (endTime !== undefined) { query += ' AND timestamp <= ?'; params.push(endTime); }

  const stmt = database.prepare(query);
  return stmt.get(...params).count;
}

function getStats() {
  const database = getDb();
  const count = database.prepare('SELECT COUNT(*) as count FROM data_records').get();
  const metrics = database.prepare(`
    SELECT metric, COUNT(*) as count, AVG(value) as avg_value 
    FROM data_records 
    GROUP BY metric
  `).all();
  return { totalRecords: count.count, metrics };
}

function closeDatabase() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = {
  initDatabase,
  getDb,
  insertRecord,
  insertBatch,
  getRecords,
  getRecordCount,
  getStats,
  closeDatabase
};
