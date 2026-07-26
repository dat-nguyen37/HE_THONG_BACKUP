# ============================================
# WebBackupManager - API Test Script
# ============================================

$BaseUrl = "http://localhost:3000"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  WebBackupManager API Test" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Test 1: Health Check
Write-Host "[Test 1] Health Check..." -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "$BaseUrl/health" -Method Get
    Write-Host "[OK] Server is running" -ForegroundColor Green
    Write-Host "     Status: $($health.status)" -ForegroundColor Gray
    Write-Host "     Uptime: $($health.uptime)s" -ForegroundColor Gray
} catch {
    Write-Host "[ERROR] Server is not running!" -ForegroundColor Red
    Write-Host "Please start the server first: npm run dev" -ForegroundColor Yellow
    exit 1
}
Write-Host ""

# Test 2: Login
Write-Host "[Test 2] Login..." -ForegroundColor Yellow
$loginBody = @{
    username = "admin"
    password = "Admin@123"
} | ConvertTo-Json

try {
    $loginResponse = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method Post -Body $loginBody -ContentType "application/json"
    Write-Host "[OK] Login successful" -ForegroundColor Green
    Write-Host "     User: $($loginResponse.data.user.username)" -ForegroundColor Gray
    Write-Host "     Role: $($loginResponse.data.user.role)" -ForegroundColor Gray
    $token = $loginResponse.data.tokens.accessToken
} catch {
    Write-Host "[ERROR] Login failed!" -ForegroundColor Red
    Write-Host "     $($_.Exception.Message)" -ForegroundColor Gray
    exit 1
}
Write-Host ""

# Test 3: Get Current User
Write-Host "[Test 3] Get Current User..." -ForegroundColor Yellow
try {
    $headers = @{
        Authorization = "Bearer $token"
    }
    $meResponse = Invoke-RestMethod -Uri "$BaseUrl/api/auth/me" -Method Get -Headers $headers
    Write-Host "[OK] Got current user" -ForegroundColor Green
    Write-Host "     Username: $($meResponse.data.username)" -ForegroundColor Gray
    Write-Host "     Email: $($meResponse.data.email)" -ForegroundColor Gray
    Write-Host "     Role: $($meResponse.data.role)" -ForegroundColor Gray
} catch {
    Write-Host "[ERROR] Failed to get current user!" -ForegroundColor Red
    Write-Host "     $($_.Exception.Message)" -ForegroundColor Gray
}
Write-Host ""

# Test 4: Test Unauthorized Access
Write-Host "[Test 4] Test Unauthorized Access..." -ForegroundColor Yellow
try {
    $unauthResponse = Invoke-RestMethod -Uri "$BaseUrl/api/auth/me" -Method Get -ErrorAction Stop
    Write-Host "[ERROR] Should have returned 401!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 401) {
        Write-Host "[OK] Correctly returned 401 Unauthorized" -ForegroundColor Green
    } else {
        Write-Host "[ERROR] Unexpected status code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}
Write-Host ""

# Test 5: Test Invalid Login
Write-Host "[Test 5] Test Invalid Login..." -ForegroundColor Yellow
$invalidBody = @{
    username = "admin"
    password = "wrongpassword"
} | ConvertTo-Json

try {
    $invalidResponse = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method Post -Body $invalidBody -ContentType "application/json" -ErrorAction Stop
    Write-Host "[ERROR] Should have returned 401!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 401) {
        Write-Host "[OK] Correctly returned 401 for invalid credentials" -ForegroundColor Green
    } else {
        Write-Host "[ERROR] Unexpected status code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}
Write-Host ""

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  All Tests Completed!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Read-Host "Press Enter to exit"
