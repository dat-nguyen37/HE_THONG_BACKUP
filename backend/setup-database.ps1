# ============================================
# WebBackupManager - Database Setup Script
# ============================================

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  WebBackupManager Database Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if PostgreSQL is running
$pgService = Get-Service postgresql-x64-17 -ErrorAction SilentlyContinue
if ($pgService.Status -ne "Running") {
    Write-Host "[ERROR] PostgreSQL service is not running!" -ForegroundColor Red
    Write-Host "Please start PostgreSQL service first." -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "[OK] PostgreSQL service is running" -ForegroundColor Green
Write-Host ""

# Get password
$securePassword = Read-Host "Enter PostgreSQL password for user 'postgres'" -AsSecureString
$BSTR = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
$Password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($BSTR)

# Set environment variable
$env:PGPASSWORD = $Password

$PSQL = "C:\Program Files\PostgreSQL\17\bin\psql.exe"

Write-Host "[1/4] Creating database 'webbackupmanager'..." -ForegroundColor Yellow
& $PSQL -U postgres -c "CREATE DATABASE webbackupmanager;" 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Failed to create database!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}
Write-Host "[OK] Database created successfully" -ForegroundColor Green
Write-Host ""

Write-Host "[2/4] Running migrations..." -ForegroundColor Yellow
& $PSQL -U postgres -d webbackupmanager -f "database\migrations\001_create_auth_tables.sql" 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Failed to run migrations!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}
Write-Host "[OK] Migrations completed successfully" -ForegroundColor Green
Write-Host ""

Write-Host "[3/4] Generating bcrypt hash for admin password..." -ForegroundColor Yellow
$hash = node -e "const bcrypt = require('bcryptjs'); bcrypt.hash('Admin@123', 10).then(hash => console.log(hash));"
Write-Host "[OK] Hash generated: $hash" -ForegroundColor Green
Write-Host ""

Write-Host "[4/4] Creating default admin user..." -ForegroundColor Yellow
$insertQuery = "INSERT INTO users (username, email, password_hash, full_name, role, status) VALUES ('admin', 'admin@webbackupmanager.com', '$hash', 'System Administrator', 'admin', 'active') ON CONFLICT (username) DO NOTHING;"
& $PSQL -U postgres -d webbackupmanager -c "$insertQuery" 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Failed to create admin user!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}
Write-Host "[OK] Admin user created successfully" -ForegroundColor Green
Write-Host ""

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Default admin credentials:" -ForegroundColor Yellow
Write-Host "  Username: admin" -ForegroundColor White
Write-Host "  Password: Admin@123" -ForegroundColor White
Write-Host ""
Write-Host "⚠️  CHANGE THIS PASSWORD IN PRODUCTION!" -ForegroundColor Red
Write-Host ""
Read-Host "Press Enter to exit"
