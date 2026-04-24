const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const http = require('http');
const { Pool } = require('pg');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '../public')));

// Default database configuration (can be overridden via API)
let dbConfig = {
  host: process.env.DB_HOST || 'db',
  port: process.env.DB_PORT || 5432,
  name: process.env.DB_NAME || 'bankdb',
  user: process.env.DB_USER || 'bankuser',
  password: process.env.DB_PASSWORD || 'bankpass123'
};

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Health check endpoint - checks all services
app.post('/api/health', async (req, res) => {
  // Get database config from request or use default
  const configFromRequest = req.body.dbConfig;
  if (configFromRequest) {
    dbConfig = configFromRequest;
  }

  const health = {
    webserver: { status: 'down', latency: 0 },
    database: { status: 'down', latency: 0 },
    switch: { status: 'up', latency: 0 } // Assume switch is always up for demo
  };

  // Check webserver (use bank-app hostname for Docker connectivity)
  try {
    const startTime = Date.now();
    const response = await Promise.race([
      checkService('bank-app', 3000, '/health', 2000),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3000))
    ]);
    health.webserver.latency = Date.now() - startTime;
    if (response) {
      health.webserver.status = 'up';
    }
  } catch (err) {
    health.webserver.status = 'down';
  }

  // Check database
  try {
    const startTime = Date.now();
    await Promise.race([
      checkDatabase(
        dbConfig.host,
        dbConfig.port,
        dbConfig.name,
        dbConfig.user,
        dbConfig.password
      ),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3000))
    ]);
    health.database.latency = Date.now() - startTime;
    health.database.status = 'up';
  } catch (err) {
    health.database.status = 'down';
  }

  res.json({
    timestamp: new Date().toISOString(),
    health,
    config: {
      dbHost: dbConfig.host,
      dbPort: dbConfig.port
    }
  });
});

// Helper function to check HTTP service
function checkService(host, port, path, timeout) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: host,
      port: port,
      path: path,
      method: 'GET',
      timeout: timeout
    };

    const req = http.request(options, (res) => {
      if (res.statusCode === 200) {
        resolve(true);
      } else {
        reject(new Error(`Status ${res.statusCode}`));
      }
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Timeout'));
    });

    req.end();
  });
}

// Helper function to check database
function checkDatabase(host, port, database, user, password) {
  return new Promise((resolve, reject) => {
    const pool = new Pool({
      user,
      password: password || '',
      host,
      port: parseInt(port),
      database,
      connectionTimeoutMillis: 3000,
      statement_timeout: 3000,
      application_name: 'bank_monitor'
    });

    pool.query('SELECT NOW()', (err, result) => {
      pool.end(() => {
        if (err) {
          reject(err);
        } else {
          resolve(result);
        }
      });
    });
  });
}

// Start server
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`✓ Bank Monitor running on port ${PORT}`);
});
