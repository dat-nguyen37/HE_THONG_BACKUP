@echo off
REM ============================================
REM WebBackupManager - API Test Script
REM ============================================

echo.
echo ========================================
echo   WebBackupManager API Test
echo ========================================
echo.

set BASE_URL=http://localhost:3000

echo [1/3] Testing Health Check...
echo.
curl -s %BASE_URL%/health
echo.
echo.

echo [2/3] Testing Login...
echo.
curl -s -X POST %BASE_URL%/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"username\":\"admin\",\"password\":\"Admin@123\"}"
echo.
echo.

echo [3/3] Testing Get Current User (with token)...
echo.
echo Copy the accessToken from login response and paste below:
set /p TOKEN="Token: "

curl -s -X GET %BASE_URL%/api/auth/me ^
  -H "Authorization: Bearer %TOKEN%"
echo.
echo.

echo ========================================
echo   Test Complete!
echo ========================================
echo.
pause
