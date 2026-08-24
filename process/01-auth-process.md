# Auth Module - Process Log

## Trạng thái hiện tại
- **Module:** Authentication & Authorization
- **Bắt đầu:** 2026-07-23
- **Trạng thái:** In Progress

---

## Log

[2026-07-23T16:10:00] - Khởi tạo project structure - done - Tạo thư mục frontend/ và backend/ theo yêu cầu user
[2026-07-23T16:15:00] - Tạo backend config - done - package.json, tsconfig.json, .env.example
[2026-07-23T16:20:00] - password.service.ts - done - Hash/verify password bằng bcrypt, validate strength
[2026-07-23T16:25:00] - token.service.ts - done - JWT generate/verify, access + refresh tokens
[2026-07-23T16:30:00] - auth.types.ts - done - TypeScript interfaces cho auth module
[2026-07-23T16:35:00] - user.repository.ts - done - Database CRUD operations cho users
[2026-07-23T16:40:00] - auth.service.ts - done - Main auth logic (login, logout, refresh, password reset)
[2026-07-23T16:45:00] - auth.middleware.ts - done - JWT verification middleware
[2026-07-23T16:50:00] - role.middleware.ts - done - Role-based authorization middleware
[2026-07-23T16:55:00] - auth.validator.ts - done - Input validation cho auth endpoints
[2026-07-23T17:00:00] - auth.controller.ts - done - HTTP request handlers cho auth
[2026-07-23T17:05:00] - auth.routes.ts - done - Express router cho auth endpoints
[2026-07-23T17:10:00] - index.ts - done - Express app setup và database connection
[2026-07-23T17:15:00] - Database migration SQL - done - Auth tables (users, refresh_tokens, login_history)
[2026-07-23T17:20:00] - Database setup scripts - done - setup-database.bat, setup-database.ps1
[2026-07-23T17:25:00] - API test scripts - done - test-api.bat, test-api.ps1
[2026-07-23T17:30:00] - README updates - done - Setup instructions, testing guide
[2026-07-23T17:35:00] - Sequelize Migration - done - Chuyển từ raw SQL sang Sequelize ORM
[2026-07-23T17:40:00] - Sequelize Models - done - User, RefreshToken, LoginHistory models
[2026-07-23T17:45:00] - Database Config - done - Auto-create DB, auto-sync models
[2026-07-23T17:50:00] - Updated Services - done - AuthService dùng Sequelize models
[2026-07-23T17:55:00] - Updated Controllers - done - AuthController không cần Pool
[2026-07-23T18:00:00] - Updated Middlewares - done - AuthMiddleware dùng Sequelize
[2026-07-23T18:05:00] - Cleanup repositories - done - Xóa user.repository.ts (raw SQL)
[2026-07-25T16:45:00] - Token refresh interceptor - done - Auto-refresh khi TOKEN_EXPIRED, retry request với token mới
[2026-07-25T16:50:00] - Session expired handling - done - Hiển thị thông báo "Phiên đăng nhập đã hết hạn" trên LoginPage
[2026-07-25T16:55:00] - Session expired callback - done - setSessionExpiredCallback để notify từ api.ts → AuthContext
[2026-07-25T17:00:00] - Build verify - done - `vite build` thành công
[2026-07-23T18:30:00] - Frontend project setup - done - package.json, vite.config.ts, tsconfig, tailwind.config.js với design tokens từ design-exports
[2026-07-23T18:35:00] - Shared components - done - Header, Footer, AuthLayout, ProtectedRoute
[2026-07-23T18:40:00] - AuthContext + API service - done - AuthProvider, useAuth hook, authApi (login/logout/forgotPassword/resetPassword)
[2026-07-23T18:45:00] - LoginPage - done - Form login với 3 states: default, error (shake animation + red border), loading (spinner)
[2026-07-23T18:50:00] - ForgotPasswordPage - done - Email input form, gửi reset link
[2026-07-23T18:55:00] - ResetPasswordPage - done - New password + confirm password với password strength indicator
[2026-07-23T19:00:00] - ResetPasswordSuccessPage - done - Success screen "Reset link sent!"
[2026-07-23T19:05:00] - DashboardPage - done - Protected page mẫu cho testing auth flow
[2026-07-23T19:10:00] - React Router setup - done - Routes: /login, /forgot-password, /reset-password, /dashboard (protected)
[2026-07-23T19:15:00] - Build + Dev server - done - Frontend chạy trên http://localhost:3001, proxy /api -> backend:3000

---

## Các bước tiếp theo
1. [x] Phase 1: Core Auth (password.service.ts, token.service.ts) - DONE
2. [x] Phase 2: Middleware (auth.middleware.ts, role.middleware.ts) - DONE
3. [x] Phase 3: API Layer (validators, controllers, routes) - DONE
4. [x] Phase 4: Frontend (LoginForm, ProtectedRoute, etc.) - DONE
5. [ ] Phase 5: Testing - IN PROGRESS

---

## Auth Repository Extraction - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Tách DB queries từ auth.service.ts và two-factor.service.ts ra repositories

### Changes:
- Tạo `auth.repository.ts` - User, RefreshToken, LoginHistory queries
- Tạo `two-factor.repository.ts` - TwoFactorConfig queries
- Refactor `auth.service.ts` - Dùng authRepository thay vì import models trực tiếp
- Refactor `two-factor.service.ts` - Dùng twoFactorRepository thay vì import models trực tiếp

### Files Created:
- `backend/src/modules/auth/repositories/auth.repository.ts`
- `backend/src/modules/auth/repositories/two-factor.repository.ts`

### Files Modified:
- `backend/src/modules/auth/services/auth.service.ts` - Dùng repository
- `backend/src/modules/auth/services/two-factor.service.ts` - Dùng repository
