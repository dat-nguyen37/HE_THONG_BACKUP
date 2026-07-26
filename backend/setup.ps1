# ============================================
# WebBackupManager - Quick Setup Script
# ============================================

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  WebBackupManager Quick Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Install dependencies
Write-Host "[1/3] Installing dependencies..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Failed to install dependencies!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}
Write-Host "[OK] Dependencies installed" -ForegroundColor Green
Write-Host ""

# Step 2: Create .env file
Write-Host "[2/3] Creating .env file..." -ForegroundColor Yellow
if (Test-Path .env) {
    Write-Host "[INFO] .env file already exists, skipping..." -ForegroundColor Gray
} else {
    Copy-Item .env.example .env
    Write-Host "[OK] .env file created" -ForegroundColor Green
    Write-Host "[INFO] Please edit .env with your database password" -ForegroundColor Yellow
}
Write-Host ""

# Step 3: Prompt for database password
Write-Host "[3/3] Database configuration..." -ForegroundColor Yellow
$dbPassword = Read-Host "Enter PostgreSQL password for user 'postgres'"

# Update .env with password
$envContent = Get-Content .env -Raw
$envContent = $envContent -replace 'DB_PASSWORD=your_password', "DB_PASSWORD=$dbPassword"
Set-Content .env $envContent

Write-Host "[OK] Database password configured" -ForegroundColor Green
Write-Host ""

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Setup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "To start the server:" -ForegroundColor Yellow
Write-Host "  npm run dev" -ForegroundColor White
Write-Host ""
Write-Host "The server will automatically:" -ForegroundColor Gray
Write-Host "  1. Create database if not exists" -ForegroundColor Gray
Write-Host "  2. Create all tables" -ForegroundColor Gray
Write-Host "  3. Create default admin user" -ForegroundColor Gray
Write-Host ""
Write-Host "Default credentials:" -ForegroundColor Yellow
Write-Host "  Username: admin" -ForegroundColor White
Write-Host "  Password: Admin@123" -ForegroundColor White
Write-Host ""
Read-Host "Press Enter to exit"
