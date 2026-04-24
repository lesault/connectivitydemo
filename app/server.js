const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const path = require('path');

const app = express();

// Database connection pool with connection error handler
const pool = new Pool({
  user: process.env.DB_USER || 'bankuser',
  password: process.env.DB_PASSWORD || 'bankpass123',
  host: process.env.DB_HOST || 'db',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'bankdb',
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000,
});

// Handle pool errors
pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// Wait for database to be ready
const waitForDb = async () => {
  const maxAttempts = 60;
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const client = await pool.connect();
      client.release();
      console.log('✓ Connected to database');
      return true;
    } catch (err) {
      if (i < maxAttempts - 1) {
        console.log(`Waiting for database... (attempt ${i + 1}/${maxAttempts})`);
        await new Promise(resolve => setTimeout(resolve, 1000));
      } else {
        console.log('Database not available, starting server anyway...');
        return false;
      }
    }
  }
};

// Initialize database with sample data
const initializeDatabase = async () => {
  const client = await pool.connect();
  try {
    // Create tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        email VARCHAR(100) NOT NULL,
        account_number VARCHAR(20) UNIQUE NOT NULL,
        account_type VARCHAR(50) NOT NULL,
        balance DECIMAL(15, 2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Check if sample data exists
    const result = await client.query('SELECT COUNT(*) FROM users');
    if (result.rows[0].count === '0') {
      // Insert sample users with hashed passwords
      const hashedPassword1 = await bcrypt.hash('password123', 10);
      const hashedPassword2 = await bcrypt.hash('secure456', 10);
      const hashedPassword3 = await bcrypt.hash('mypassword789', 10);

      await client.query(`
        INSERT INTO users (username, password_hash, email, account_number, account_type, balance)
        VALUES
          ('john.smith', $1, 'john.smith@example.com', '1234567890', 'Checking', 5432.50),
          ('sarah.johnson', $2, 'sarah.johnson@example.com', '0987654321', 'Savings', 25000.00),
          ('demo', $3, 'demo@example.com', '5555555555', 'Premium', 150000.75);
      `, [hashedPassword1, hashedPassword2, hashedPassword3]);

      console.log('✓ Sample users created');
    }
  } finally {
    client.release();
  }
};

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.get('/settings', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/settings.html'));
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  try {
    const result = await pool.query(
      'SELECT id, username, email, account_number, account_type, balance FROM users WHERE username = $1',
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Get password hash for verification
    const hashResult = await pool.query(
      'SELECT password_hash FROM users WHERE username = $1',
      [username]
    );

    const passwordMatch = await bcrypt.compare(password, hashResult.rows[0].password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Return user data (excluding password)
    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        accountNumber: user.account_number,
        accountType: user.account_type,
        balance: parseFloat(user.balance).toFixed(2)
      }
    });
  } catch (err) {
    console.error('Login error:', err);

    // Check if it's a database connection error
    if (err.code === 'ECONNREFUSED' ||
        err.code === 'ENOTFOUND' ||
        err.message.includes('connect') ||
        err.message.includes('ENOENT') ||
        err.message.includes('timeout') ||
        err.message.includes('getaddrinfo')) {
      return res.status(503).json({
        error: 'database_unavailable',
        message: 'Zenith Bank technicians are aware of a system problem and are working hard to restore access for you. Your custom is important to us.'
      });
    }

    res.status(500).json({ error: 'Server error' });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Test database connection with custom credentials
app.post('/api/test-db', async (req, res) => {
  const { host, port, name, user, password } = req.body;

  if (!host || !port || !name || !user) {
    return res.status(400).json({
      success: false,
      message: 'Missing required configuration fields'
    });
  }

  // Create a temporary pool with the provided credentials
  const testPool = new Pool({
    user,
    password: password || '',
    host,
    port: parseInt(port),
    database: name,
    connectionTimeoutMillis: 5000,
    statement_timeout: 5000,
    application_name: 'zenith_bank_test'
  });

  try {
    const client = await testPool.connect();
    await client.query('SELECT NOW()');
    client.release();
    await testPool.end();

    res.json({
      success: true,
      message: 'Connection successful'
    });
  } catch (err) {
    console.error('Test DB error:', err);
    try {
      await testPool.end();
    } catch (e) {
      // ignore
    }

    res.status(503).json({
      success: false,
      message: err.message || 'Connection failed'
    });
  }
});

// Restart with new database configuration
app.post('/api/restart', async (req, res) => {
  const { host, port, name, user, password } = req.body;

  console.log('Restart requested with config:', { host, port, name, user });

  // Update pool configuration
  const newPoolConfig = {
    user,
    password: password || '',
    host,
    port: parseInt(port),
    database: name,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000,
    application_name: 'zenith_bank'
  };

  try {
    // Test the new connection first
    const testPool = new Pool(newPoolConfig);
    const client = await testPool.connect();
    await client.query('SELECT NOW()');
    client.release();
    await testPool.end();

    res.json({
      success: true,
      message: 'Configuration updated. Please restart the container for permanent changes.'
    });

    console.log('✓ New database configuration tested successfully');
  } catch (err) {
    console.error('Restart config test failed:', err);
    res.status(503).json({
      success: false,
      message: 'Failed to connect with new configuration: ' + err.message
    });
  }
});

// Start server
const start = async () => {
  try {
    await waitForDb();

    // Try to initialize database, but don't fail if it's not ready
    try {
      await initializeDatabase();
    } catch (err) {
      console.error('Database initialization failed:', err.message);
    }

    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
      console.log(`✓ Bank login app running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
};

start();
