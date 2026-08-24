# Frontend Auth Module - Express Architecture Alignment

## Trạng thái hiện tại
- **Module:** Frontend Auth - API Layer Redesign
- **Bắt đầu:** 2026-07-23
- **Trạng thái:** Done

---

## Log

[2026-07-23T19:20:00] - Review plan architecture - done - Đọc plan/00-express-architecture.md, xác định các yêu cầu API
[2026-07-23T19:25:00] - Redesign api.ts - done - Response format: { success, data/error: { code, message } }. Thêm ApiError class, getAuthHeaders(), các interface types khớp backend
[2026-07-23T19:30:00] - Update AuthContext.tsx - done - login(username, password, rememberMe) thay vì login({...}). checkAuth dùng GET /api/auth/me. Lưu refreshToken vào sessionStorage
[2026-07-23T19:35:00] - Update LoginPage.tsx - done - Gọi login(username, password, rememberMe) đúng signature mới
[2026-07-23T19:40:00] - Update ForgotPasswordPage.tsx - done - Dùng ApiError cho error handling
[2026-07-23T19:45:00] - Update ResetPasswordPage.tsx - done - Gửi { token, password } thay vì { token, newPassword }. Dùng ApiError
[2026-07-23T19:50:00] - Build verify - done - `vite build` thành công, không có lỗi

---

## API Endpoints Alignment

| Frontend Call | Backend Endpoint | Method | Auth Required |
|---------------|-----------------|--------|---------------|
| `authApi.login()` | `POST /api/auth/login` | POST | No |
| `authApi.logout()` | `POST /api/auth/logout` | POST | Yes |
| `authApi.refreshToken()` | `POST /api/auth/refresh` | POST | No |
| `authApi.forgotPassword()` | `POST /api/auth/forgot-password` | POST | No |
| `authApi.resetPassword()` | `POST /api/auth/reset-password` | POST | No |
| `authApi.changePassword()` | `PUT /api/auth/change-password` | PUT | Yes |
| `authApi.getMe()` | `GET /api/auth/me` | GET | Yes |

## Response Format (Matched)

```json
// Success
{ "success": true, "data": { ... } }

// Error
{ "success": false, "error": { "code": "INVALID_CREDENTIALS", "message": "Invalid username or password" } }
```

---

## Backend Module Structure - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Tạo index.ts cho tất cả backend modules, cập nhật imports

### Changes:
- Tạo `backend/src/modules/<module>/index.ts` cho 9 modules: auth, connection, backup, restore, file, dashboard, email, alert, ssh
- Module index re-export routes và services từ locations gốc (gradual migration)
- `backend/src/index.ts` import từ modules thay vì từ controllers/routes riêng lẻ
- FileSync module giữ nguyên cấu trúc đầy đủ (repositories, services, controllers, routes, connectors)

### Cấu trúc mới:
```
backend/src/modules/
├── auth/index.ts          ← export createAuthRoutes, createTwoFactorRoutes
├── connection/index.ts    ← export createConnectionRoutes
├── backup/index.ts        ← export createBackupRoutes, createScheduleRoutes, schedulerService
├── restore/index.ts       ← export createRestoreRoutes
├── file/index.ts          ← export createFileRoutes, createRetentionRoutes, retentionScheduler
├── dashboard/index.ts     ← export createDashboardRoutes
├── email/index.ts         ← export createEmailRoutes
├── alert/index.ts         ← export createAlertRoutes
├── ssh/index.ts           ← export createSshRoutes, healthCheckScheduler
└── filesync/              ← Full module structure (repositories, services, etc.)
```
