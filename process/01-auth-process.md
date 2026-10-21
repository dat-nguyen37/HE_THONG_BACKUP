# Auth Module - Process Log

## Trạng thái hiện tại
- **Module:** Authentication & Authorization
- **Bắt đầu:** 2026-07-23
- **Trạng thái:** Done (Phase 5 kiểm thử xong 2026-10-21)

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
5. [x] Phase 5: Testing - DONE 2026-10-21 (xem mục cuối)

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

## Phase 5 — Kiểm thử đầu-cuối - Added 2026-10-21

**Trạng thái:** done

**Changes**
- [2026-10-21T00:00:00+07:00] - Kiểm thử HTTP - done - backend dev thật, 2 tài khoản tạm (admin + viewer, xoá sau khi chạy): đăng nhập đúng/sai/thiếu trường/user không tồn tại; `/me` không lộ `password_hash`; không token/token rác → 401; refresh xoay vòng (dùng lại token cũ → 401); viewer đọc 200, ghi 403, SSH 403; đổi mật khẩu → access + refresh token cũ bị thu hồi ngay, mật khẩu cũ hết dùng; đăng xuất thu hồi refresh token; 2FA bật (mã sai từ chối) → login chỉ trả `tempToken`, tempToken không làm access token, `login/2fa` mã sai 400 `2FA_ERROR`, mã đúng ra token; sai 5 lần → khoá 15 phút (403), access token đang có cũng bị chặn 403 — **31/31 PASS**
- [2026-10-21T00:00:00+07:00] - Sửa lỗi - done - `POST /auth/refresh` với refresh token hết hạn/sai chữ ký (hoặc gửi nhầm access token) trả **500 INTERNAL_ERROR** vì `verifyRefreshToken` ném `Error` thường → nay `UnauthorizedError` 401 ("Phiên đăng nhập đã hết hạn" / "Refresh token không hợp lệ"). Frontend không tự refresh lại cho `/auth/refresh` nên không lặp
- Ghi chú: rate limit đăng nhập 10 lần/15 phút/IP chặn trước khi tới ngưỡng khoá tài khoản khi thử liên tục từ 1 IP — phần khoá tài khoản kiểm tra bằng cách gọi thẳng `authService.login`

**Files Created/Modified**
- backend: `modules/auth/services/auth.service.ts`

## Auth chuyển sang Joi - Added 2026-10-21

**Trạng thái:** done

**Changes**
- [2026-10-21T00:00:00+07:00] - Validator - done - `auth.validator.ts` viết lại bằng Joi (`loginSchema`, `forgotPasswordSchema`, `resetPasswordSchema`, `changePasswordSchema`, `refreshTokenSchema`), giữ nguyên thông báo lỗi cũ; mật khẩu mới khác mật khẩu cũ = `invalid(Joi.ref(...))`, xác nhận = `valid(Joi.ref(...))`; email `trim().lowercase()` (thay `normalizeEmail`)
- [2026-10-21T00:00:00+07:00] - Route - done - dùng `validateBody`; thêm `validateBody(loginTwoFactorSchema)` cho `/login/2fa` (trước đây không validate). Gỡ `express-validator`
- [2026-10-21T00:00:00+07:00] - Kiểm tra - done - bài test đầu-cuối Phase 5 thêm 7 ca validation → 38/38 PASS

**Files Created/Modified**
- backend: `modules/auth/validators/auth.validator.ts`, `modules/auth/routes/auth.routes.ts`, `package.json`, `package-lock.json`
