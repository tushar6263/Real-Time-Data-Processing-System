/**
 * Data API Routes - High-frequency data ingestion and retrieval
 */

const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { validationMiddleware, validateBatch } = require('../middleware/requestValidator');

// Batch ingest - validated, async-friendly
router.post('/ingest', validationMiddleware(validateBatch), async (req, res) => {
  try {
    const { records } = req.validatedData;
    
    if (!records || records.length === 0) {
      return res.status(400).json({
        error: 'Validation Failed',
        message: 'At least one record is required'
      });
    }

    const inserted = db.insertBatch(records);
    
    res.status(201).json({
      success: true,
      inserted,
      message: `Successfully ingested ${inserted} records`
    });
  } catch (err) {
    console.error('Ingest error:', err);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to persist records'
    });
  }
});

// Single record ingest
router.post('/records', async (req, res) => {
  try {
    const { validateDataRecord } = require('../middleware/requestValidator');
    const validation = validateDataRecord(req.body || {});
    
    if (!validation.valid) {
      return res.status(400).json({
        error: 'Validation Failed',
        details: validation.errors
      });
    }

    db.insertRecord(validation.data);
    
    res.status(201).json({
      success: true,
      message: 'Record created'
    });
  } catch (err) {
    console.error('Record create error:', err);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to create record'
    });
  }
});

// Get records with filtering
router.get('/records', (req, res) => {
  try {
    const options = {
      limit: Math.min(parseInt(req.query.limit, 10) || 5000, 5000),
      offset: Math.max(0, parseInt(req.query.offset, 10) || 0),
      metric: req.query.metric || undefined,
      source: req.query.source || undefined,
      startTime: req.query.startTime ? parseInt(req.query.startTime, 10) : undefined,
      endTime: req.query.endTime ? parseInt(req.query.endTime, 10) : undefined,
      orderBy: req.query.orderBy || 'timestamp',
      order: req.query.order || 'DESC'
    };

    const records = db.getRecords(options);
    const total = db.getRecordCount({
      metric: options.metric,
      source: options.source,
      startTime: options.startTime,
      endTime: options.endTime
    });

    res.json({
      records,
      pagination: {
        total,
        limit: options.limit,
        offset: options.offset,
        hasMore: options.offset + records.length < total
      }
    });
  } catch (err) {
    console.error('Get records error:', err);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to fetch records'
    });
  }
});

// Stats endpoint
router.get('/stats', (req, res) => {
  try {
    const stats = db.getStats();
    res.json(stats);
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to fetch statistics'
    });
  }
});

module.exports = router;
