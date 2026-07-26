# WebBackupManager Backend

Backend API cho hệ thống quản lý backup WebBackupManager.

## 🚀 Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Language:** TypeScript
- **ORM:** Sequelize
- **Database:** PostgreSQL
- **Cache:** Redis
- **Authentication:** JWT (JSON Web Tokens)

## 📁 Cấu trúc thư mục

```
backend/
├── src/
│   ├── controllers/      # HTTP request handlers
│   ├── database/
│   │   ├── models/       # Sequelize models
│   │   ├── config.ts     # Database configuration
│   │   └── seed.ts       # Seed data
│   ├── middlewares/       # Auth, role, validation middlewares
│   ├── routes/           # Express routers
│   ├── services/         # Business logic
│   ├── types/            # TypeScript interfaces
│   └── index.ts          # App entry point
├── database/
│   ├── migrations/       # SQL migrations (for reference)
│   └── seeds/            # Seed data (for reference)
├── package.json
├── tsconfig.json
└── .env.example
```

## 🛠️ Setup

### Quick Start (Windows)

```powershell
# 1. Run setup script (installs deps + configures .env)
cd backend
.\setup.ps1

# 2. Start server (auto-creates database & tables)
npm run dev
```

### Manual Setup

```powershell
# 1. Install dependencies
cd backend
npm install

# 2. Copy environment file
Copy-Item .env.example .env

# 3. Edit .env with your database password
notepad .env

# 4. Start server (auto-creates everything!)
npm run dev
```

### What Happens on First Run

When you start the server for the first time, Sequelize will automatically:

1. ✅ Connect to PostgreSQL
2. ✅ Create database `webbackupmanager` if not exists
3. ✅ Create all tables (users, refresh_tokens, login_history)
4. ✅ Create default admin user

### Default Credentials

```
Username: admin
Password: Admin@123
```

⚠️ **CHANGE THIS PASSWORD IN PRODUCTION!**

## 📚 API Endpoints

### Auth

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/login` | Login | ❌ |
| POST | `/api/auth/logout` | Logout | ✅ |
| POST | `/api/auth/refresh` | Refresh token | ❌ |
| POST | `/api/auth/forgot-password` | Request password reset | ❌ |
| POST | `/api/auth/reset-password` | Reset password | ❌ |
| PUT | `/api/auth/change-password` | Change password | ✅ |
| GET | `/api/auth/me` | Get current user | ✅ |

### Example Request

#### Login

```bash
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "Admin@123",
  "rememberMe": false
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "username": "admin",
      "email": "admin@example.com",
      "role": "admin"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIs...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
    }
  }
}
```

## 🔐 Security Features

- **Password Hashing:** bcrypt with 10 salt rounds
- **JWT Tokens:** Short-lived access tokens (15 min)
- **Rate Limiting:** 5 login attempts per 15 minutes
- **Account Lockout:** Auto-lock after 5 failed attempts
- **Token Revocation:** Token versioning for logout
- **Input Validation:** express-validator for all inputs

## 🧪 Testing

### Unit Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm run test:coverage
```

### API Testing

After starting the server, test the API endpoints:

#### Quick Test (PowerShell)

```powershell
# Run all API tests
.\test-api.ps1
```

#### Manual Test with cURL

```bash
# Health Check
curl http://localhost:3000/health

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@123"}'

# Get Current User (replace TOKEN with actual token)
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer TOKEN"
```

#### Test with Postman

1. Import the collection from `postman/` folder (if available)
2. Or manually create requests following the API endpoints table below

## 📝 Development Notes

- Follow the process log in `process/01-auth-process.md`
- Document decisions in `docs/DECISIONS.md`
- Use TypeScript strict mode
- Write tests for new features

## 🚦 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `DB_HOST` | PostgreSQL host | localhost |
| `DB_PORT` | PostgreSQL port | 5432 |
| `DB_NAME` | Database name | webbackupmanager |
| `DB_USER` | Database user | postgres |
| `DB_PASSWORD` | Database password | - |
| `JWT_SECRET` | JWT secret key | - |
| `REDIS_HOST` | Redis host | localhost |
| `REDIS_PORT` | Redis port | 6379 |

## 📄 License

Private - WebBackupManager
