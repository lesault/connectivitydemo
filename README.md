# Zenith Bank - Login Application

A fictional bank login web application built with Node.js, Express, and PostgreSQL, fully containerized with Docker.

## Features

- 🎨 Beautiful, modern login interface with fictional bank branding
- 🔐 Secure password hashing with bcrypt
- 💾 PostgreSQL database with sample user data
- 🐳 Docker & Docker Compose for easy deployment
- 📱 Responsive design for mobile and desktop
- 🚀 Fast startup with health checks

## Demo Credentials

The application comes pre-loaded with sample accounts:

| Username | Password | Account Type | Balance |
|----------|----------|--------------|---------|
| `demo` | `mypassword789` | Premium | $150,000.75 |
| `john.smith` | `password123` | Checking | $5,432.50 |
| `sarah.johnson` | `secure456` | Savings | $25,000.00 |

## Prerequisites

- Docker and Docker Compose installed
- Port 3000 available (app) and 5432 available (database)

## Quick Start

### Using Docker Compose (Recommended)

```bash
cd bank-login-app
docker-compose up
```

The application will be available at: **http://localhost:3000**

### Manual Setup (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start PostgreSQL:**
   ```bash
   # Using Docker
   docker run -d -p 5432:5432 \
     -e POSTGRES_USER=bankuser \
     -e POSTGRES_PASSWORD=bankpass123 \
     -e POSTGRES_DB=bankdb \
     postgres:15-alpine
   ```

3. **Start the application:**
   ```bash
   npm start
   ```

   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

## Architecture

```
┌─────────────────────────────────────────┐
│           Zenith Bank App               │
│                                         │
│  ┌───────────────────────────────────┐  │
│  │  Express.js Web Server (Port 3000)│  │
│  │  ├─ GET  /          (Login Page)  │  │
│  │  └─ POST /api/login (Auth)        │  │
│  └───────────────────────────────────┘  │
│                   │                      │
│                   │ connects to          │
│                   ▼                      │
│  ┌───────────────────────────────────┐  │
│  │ PostgreSQL Database (Port 5432)   │  │
│  │ - users table                     │  │
│  │ - account details                 │  │
│  │ - password hashes                 │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

## API Endpoints

### POST /api/login

Authenticates a user and returns account information.

**Request:**
```json
{
  "username": "demo",
  "password": "mypassword789"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "user": {
    "id": 3,
    "username": "demo",
    "email": "demo@example.com",
    "accountNumber": "5555555555",
    "accountType": "Premium",
    "balance": "150000.75"
  }
}
```

**Error Response (401):**
```json
{
  "error": "Invalid credentials"
}
```

## Database Schema

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  email VARCHAR(100) NOT NULL,
  account_number VARCHAR(20) UNIQUE NOT NULL,
  account_type VARCHAR(50) NOT NULL,
  balance DECIMAL(15, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Project Structure

```
bank-login-app/
├── app/
│   └── server.js           # Express server & API routes
├── public/
│   ├── index.html          # Login page
│   ├── style.css           # Styling
│   └── script.js           # Frontend logic
├── Dockerfile              # Container build instructions
├── docker-compose.yml      # Multi-container orchestration
├── package.json            # Dependencies
└── README.md              # This file
```

## Stopping the Application

### Docker Compose
```bash
docker-compose down
```

To also remove the database volume:
```bash
docker-compose down -v
```

## Environment Variables

- `DB_USER`: PostgreSQL username (default: `bankuser`)
- `DB_PASSWORD`: PostgreSQL password (default: `bankpass123`)
- `DB_HOST`: Database host (default: `db`)
- `DB_PORT`: Database port (default: `5432`)
- `DB_NAME`: Database name (default: `bankdb`)
- `PORT`: Application port (default: `3000`)

## Troubleshooting

### Container fails to start
- Check if ports 3000 and 5432 are already in use
- Ensure Docker daemon is running

### Can't connect to database
- Wait 30 seconds for PostgreSQL to fully initialize
- Check logs with `docker-compose logs db`

### Port already in use
Modify the port mapping in `docker-compose.yml`:
```yaml
ports:
  - "3001:3000"  # Change host port to 3001
```

## Security Notes

**This is a demo application.** For production:
- Use environment variables for sensitive credentials
- Implement HTTPS/TLS encryption
- Add CSRF protection
- Implement rate limiting
- Add comprehensive input validation
- Use a secrets management system

## Future Enhancements

- [ ] Transaction history
- [ ] Transfer functionality
- [ ] Account management
- [ ] Two-factor authentication
- [ ] Audit logging
- [ ] Database backup procedures

## License

For demonstration and educational purposes only.
