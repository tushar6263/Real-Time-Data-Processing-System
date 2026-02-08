/**
 * Custom Request Validation Middleware (No third-party validation libraries)
 * Handles invalid payloads, type safety, and schema validation
 */

const VALIDATION_RULES = {
  string: (value, opts = {}) => {
    if (typeof value !== 'string') return { valid: false, message: 'Must be a string' };
    const str = value.trim();
    if (opts.minLength && str.length < opts.minLength) 
      return { valid: false, message: `Min length ${opts.minLength}` };
    if (opts.maxLength && str.length > opts.maxLength) 
      return { valid: false, message: `Max length ${opts.maxLength}` };
    if (opts.pattern && !opts.pattern.test(str)) 
      return { valid: false, message: 'Invalid format' };
    return { valid: true, value: str };
  },
  number: (value, opts = {}) => {
    const num = Number(value);
    if (isNaN(num) || !Number.isFinite(num)) 
      return { valid: false, message: 'Must be a valid number' };
    if (opts.min !== undefined && num < opts.min) 
      return { valid: false, message: `Min value ${opts.min}` };
    if (opts.max !== undefined && num > opts.max) 
      return { valid: false, message: `Max value ${opts.max}` };
    return { valid: true, value: num };
  },
  timestamp: (value) => {
    const num = Number(value);
    if (isNaN(num) || !Number.isFinite(num)) 
      return { valid: false, message: 'Invalid timestamp' };
    const min = 0;
    const max = Date.now() + 86400000; // Allow 1 day in future
    if (num < min || num > max) 
      return { valid: false, message: 'Timestamp out of range' };
    return { valid: true, value: Math.floor(num) };
  },
  enum: (value, opts = {}) => {
    const values = opts.values || [];
    if (!values.includes(value)) 
      return { valid: false, message: `Must be one of: ${values.join(', ')}` };
    return { valid: true, value };
  },
  array: (value, opts = {}) => {
    if (!Array.isArray(value)) 
      return { valid: false, message: 'Must be an array' };
    if (opts.maxItems && value.length > opts.maxItems) 
      return { valid: false, message: `Max ${opts.maxItems} items` };
    return { valid: true, value };
  },
  object: (value) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value))
      return { valid: false, message: 'Must be an object' };
    return { valid: true, value };
  }
};

function validateSchema(data, schema, path = '') {
  const errors = [];
  const result = {};

  for (const [field, rules] of Object.entries(schema)) {
    const value = data[field];
    const fieldPath = path ? `${path}.${field}` : field;

    if (rules.required && (value === undefined || value === null || value === '')) {
      errors.push({ field: fieldPath, message: 'Required field' });
      continue;
    }

    if (!rules.required && (value === undefined || value === null)) continue;

    const validator = VALIDATION_RULES[rules.type];
    if (!validator) {
      errors.push({ field: fieldPath, message: `Unknown type: ${rules.type}` });
      continue;
    }

    const validation = validator(value, rules);
    if (!validation.valid) {
      errors.push({ field: fieldPath, message: validation.message });
    } else {
      result[field] = validation.value;
    }
  }

  return { valid: errors.length === 0, data: result, errors };
}

// Schema for data record ingestion
const DATA_RECORD_SCHEMA = {
  id: { type: 'string', required: false, maxLength: 64 },
  timestamp: { type: 'timestamp', required: true },
  value: { type: 'number', required: true },
  metric: { type: 'string', required: true, minLength: 1, maxLength: 64 },
  source: { type: 'string', required: true, minLength: 1, maxLength: 128 },
  tags: { type: 'object', required: false }
};

// Schema for batch ingestion (max 100 records per request)
const BATCH_SCHEMA = {
  records: {
    type: 'array',
    required: true,
    maxItems: 100,
    itemSchema: DATA_RECORD_SCHEMA
  }
};

function validateDataRecord(record) {
  return validateSchema(record, DATA_RECORD_SCHEMA);
}

function validateBatch(body) {
  if (!body || typeof body !== 'object') {
    return { valid: false, data: null, errors: [{ field: 'body', message: 'Request body must be a valid JSON object' }] };
  }

  const arrayCheck = VALIDATION_RULES.array(body.records, { maxItems: 100 });
  if (!arrayCheck.valid) {
    return { valid: false, data: null, errors: [{ field: 'records', message: arrayCheck.message }] };
  }

  const records = [];
  const errors = [];

  for (let i = 0; i < body.records.length; i++) {
    const validation = validateDataRecord(body.records[i]);
    if (validation.valid) {
      records.push(validation.data);
    } else {
      validation.errors.forEach(e => errors.push({ field: `records[${i}].${e.field}`, message: e.message }));
    }
  }

  return {
    valid: errors.length === 0,
    data: { records },
    errors: errors.length > 0 ? errors : null
  };
}

function validationMiddleware(validateFn) {
  return async (req, res, next) => {
    try {
      const validation = validateFn(req.body);
      
      if (!validation.valid) {
        return res.status(400).json({
          error: 'Validation Failed',
          message: 'Invalid request payload',
          details: validation.errors
        });
      }

      req.validatedData = validation.data;
      next();
    } catch (err) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Invalid JSON or malformed request body'
      });
    }
  };
}

module.exports = {
  validateSchema,
  validateDataRecord,
  validateBatch,
  validationMiddleware,
  VALIDATION_RULES
};
