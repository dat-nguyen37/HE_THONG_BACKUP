# 🚀 Quick Start Guide

Hướng dẫn nhanh để chạy Backend API.

## Prerequisites

- Node.js 18+ installed
- PostgreSQL 14+ installed and running
- npm or yarn

## Step 1: Install Dependencies

```powershell
cd backend
npm install
```

## Step 2: Setup Database

### Option A: Automated (Recommended)

```powershell
# Run the setup script
.\setup-database.ps1
```

The script will:
1. Check if PostgreSQL is running
2. Create the database
3. Run migrations
4. Create default admin user

### Option B: Manual

```powershell
# 1. Create database
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -c "CREATE DATABASE webbackupmanager;"

# 2. Run migrations
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -d webbackupmanager -f database\migrations\001_create_auth_tables.sql

# 3. Generate bcrypt hash
$hash = node -e "const bcrypt = require('bcryptjs'); bcrypt.hash('Admin@123', 10).then(hash => console.log(hash));"

# 4. Create admin user
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -d webbackupmanager -c "INSERT INTO users (username, email, password_hash, full_name, role, status) VALUES ('admin', 'admin@webbackupmanager.com', '$hash', 'System Administrator', 'admin', 'active');"
```

## Step 3: Configure Environment

```powershell
# Copy example env file
Copy-Item .env.example .env

# Edit .env with your database password
notepad .env
```

Update these lines:
```
DB_PASSWORD=your_postgres_password
JWT_SECRET=your_random_secret_key_here
```

## Step 4: Start Server

```powershell
npm run dev
```

You should see:
```
🚀 Server running on http://localhost:3000
📊 Environment: development
✅ Connected to PostgreSQL database
```

## Step 5: Test the API

### Quick Test

```powershell
# In another terminal
.\test-api.ps1
```

### Manual Test

```powershell
# Health check
Invoke-RestMethod -Uri "http://localhost:3000/health"

# Login
$body = '{"username":"admin","password":"Admin@123"}'
Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method Post -Body $body -ContentType "application/json"
```

### Test with Postman

1. Open Postman
2. Create new request:
   - **Method:** POST
   - **URL:** http://localhost:3000/api/auth/login
   - **Body:** Raw JSON
     ```json
     {
       "username": "admin",
       "password": "Admin@123"
     }
     ```
3. Click Send

## Default Credentials

```
Username: admin
Password: Admin@123
```

⚠️ **CHANGE THIS PASSWORD IN PRODUCTION!**

## API Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/health` | Health check | No |
| POST | `/api/auth/login` | Login | No |
| POST | `/api/auth/logout` | Logout | Yes |
| POST | `/api/auth/refresh` | Refresh token | No |
| POST | `/api/auth/forgot-password` | Request password reset | No |
| POST | `/api/auth/reset-password` | Reset password | No |
| PUT | `/api/auth/change-password` | Change password | Yes |
| GET | `/api/auth/me` | Get current user | Yes |

## Troubleshooting

### "Connection refused" error
- Make sure PostgreSQL is running
- Check if port 5432 is not blocked

### "Database does not exist" error
- Run the setup script again
- Or manually create the database

### "Invalid credentials" error
- Make sure you're using the correct username/password
- Check if the admin user was created (run seeds)

### "JWT secret undefined" error
- Make sure you've set JWT_SECRET in .env file

## Next Steps

1. ✅ Backend is running
2. ➡️ Setup Frontend (Phase 4)
3. ➡️ Test full authentication flow
4. ➡️ Add more features

## Need Help?

Check the main [README.md](README.md) for more details.
