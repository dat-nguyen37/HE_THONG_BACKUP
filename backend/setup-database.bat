@echo off
REM ============================================
REM WebBackupManager - Database Setup Script
REM ============================================
REM Chạy script này với quyền Admin
REM ============================================

echo.
echo ========================================
echo   WebBackupManager Database Setup
echo ========================================
echo.

REM Check if PostgreSQL is running
sc query postgresql-x64-17 | find "RUNNING"
if %errorlevel% neq 0 (
    echo [ERROR] PostgreSQL service is not running!
    echo Please start PostgreSQL service first.
    pause
    exit /b 1
)

echo [OK] PostgreSQL service is running
echo.

REM Set PostgreSQL path
set PSQL_PATH="C:\Program Files\PostgreSQL\17\bin\psql.exe"
set PGUSER=postgres

echo Enter PostgreSQL password for user 'postgres':
echo.
set /p PGPASSWORD="Password: "

echo.
echo [1/4] Creating database 'webbackupmanager'...
%PSQL_PATH% -U %PGUSER% -c "CREATE DATABASE webbackupmanager;"
if %errorlevel% neq 0 (
    echo [ERROR] Failed to create database!
    pause
    exit /b 1
)
echo [OK] Database created successfully
echo.

echo [2/4] Running migrations...
%PSQL_PATH% -U %PGUSER% -d webbackupmanager -f database\migrations\001_create_auth_tables.sql
if %errorlevel% neq 0 (
    echo [ERROR] Failed to run migrations!
    pause
    exit /b 1
)
echo [OK] Migrations completed successfully
echo.

echo [3/4] Generating bcrypt hash for admin password...
for /f "delims=" %%i in ('node -e "const bcrypt = require('bcryptjs'); bcrypt.hash('Admin@123', 10).then(hash => console.log(hash));"') do set BCRYPT_HASH=%%i
echo [OK] Hash generated: %BCRYPT_HASH%
echo.

echo [4/4] Creating default admin user...
%PSQL_PATH% -U %PGUSER% -d webbackupmanager -c "INSERT INTO users (username, email, password_hash, full_name, role, status) VALUES ('admin', 'admin@webbackupmanager.com', '%BCRYPT_HASH%', 'System Administrator', 'admin', 'active') ON CONFLICT (username) DO NOTHING;"
if %errorlevel% neq 0 (
    echo [ERROR] Failed to create admin user!
    pause
    exit /b 1
)
echo [OK] Admin user created successfully
echo.

echo ========================================
echo   Setup Complete!
echo ========================================
echo.
echo Default admin credentials:
echo   Username: admin
echo   Password: Admin@123
echo.
echo ⚠️  CHANGE THIS PASSWORD IN PRODUCTION!
echo.
pause
