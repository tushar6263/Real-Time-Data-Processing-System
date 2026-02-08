/**
 * Custom Rate Limiter - Sliding Window Counter (No third-party libraries)
 * Handles traffic spikes with memory-efficient cleanup
 */

class RateLimiter {
  constructor(options = {}) {
    this.windowMs = options.windowMs || 60000; // 1 minute
    this.maxRequests = options.maxRequests || 100;
    this.requests = new Map(); // clientId -> { timestamps: [], firstRequest: number }
    this.cleanupInterval = options.cleanupInterval || 60000; // Clean stale entries every minute
    this.maxEntries = options.maxEntries || 10000; // Prevent memory exhaustion
    this._startCleanup();
  }

  _startCleanup() {
    this._cleanupTimer = setInterval(() => {
      this._cleanup();
    }, this.cleanupInterval);
    this._cleanupTimer.unref?.(); // Allow process to exit
  }

  _cleanup() {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    
    for (const [key, data] of this.requests.entries()) {
      data.timestamps = data.timestamps.filter(t => t > cutoff);
      if (data.timestamps.length === 0) {
        this.requests.delete(key);
      }
    }

    // Emergency trim if too many entries (traffic spike protection)
    if (this.requests.size > this.maxEntries) {
      const entries = [...this.requests.entries()]
        .sort((a, b) => a[1].firstRequest - b[1].firstRequest);
      const toDelete = entries.slice(0, this.requests.size - this.maxEntries / 2);
      toDelete.forEach(([key]) => this.requests.delete(key));
    }
  }

  _getClientId(req) {
    return req.ip || 
           req.headers['x-forwarded-for']?.split(',')[0]?.trim() || 
           req.connection?.remoteAddress || 
           'unknown';
  }

  check(clientId) {
    const now = Date.now();
    const cutoff = now - this.windowMs;

    if (!this.requests.has(clientId)) {
      this.requests.set(clientId, {
        timestamps: [now],
        firstRequest: now
      });
      return { allowed: true, remaining: this.maxRequests - 1 };
    }

    const data = this.requests.get(clientId);
    data.timestamps = data.timestamps.filter(t => t > cutoff);
    data.timestamps.push(now);

    if (data.timestamps.length > this.maxRequests) {
      return { 
        allowed: false, 
        remaining: 0,
        retryAfter: Math.ceil((data.timestamps[0] + this.windowMs - now) / 1000)
      };
    }

    return { 
      allowed: true, 
      remaining: this.maxRequests - data.timestamps.length 
    };
  }

  middleware() {
    return (req, res, next) => {
      const clientId = this._getClientId(req);
      const result = this.check(clientId);

      res.setHeader('X-RateLimit-Limit', this.maxRequests);
      res.setHeader('X-RateLimit-Remaining', result.remaining);

      if (!result.allowed) {
        res.setHeader('Retry-After', result.retryAfter || 60);
        return res.status(429).json({
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: result.retryAfter
        });
      }

      next();
    };
  }

  destroy() {
    if (this._cleanupTimer) {
      clearInterval(this._cleanupTimer);
      this.requests.clear();
    }
  }
}

module.exports = RateLimiter;
