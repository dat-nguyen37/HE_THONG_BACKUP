# Plan 00: Xác thực & Phân quyền (Authentication & Authorization)

> **Backend Framework:** Express.js - Xem [00-express-architecture.md](./00-express-architecture.md) cho kiến trúc tổng thể.

## 1. Kiến trúc

### 1.1 Components (Frontend)

```
src/
├── components/
│   ├── auth/
│   │   ├── LoginForm.tsx               # Form đăng nhập
│   │   ├── ForgotPasswordForm.tsx      # Form quên mật khẩu
│   │   ├── ResetPasswordForm.tsx       # Form đặt lại mật khẩu
│   │   ├── ChangePasswordForm.tsx      # Form đổi mật khẩu
│   │   └── ProtectedRoute.tsx          # Route bảo vệ
│   ├── user/
│   │   ├── UserList.tsx                # Danh sách người dùng
│   │   ├── UserForm.tsx                # Form tạo/sửa người dùng
│   │   ├── UserCard.tsx                # Card hiển thị người dùng
│   │   └── UserProfile.tsx             # Profile cá nhân
│   └── ui/
│       ├── AuthGuard.tsx               # Component bảo vệ route
│       └── RoleBadge.tsx               # Badge hiển thị vai trò
```

### 1.2 Services (Backend)

```
src/
├── services/
│   ├── auth.service.ts                 # Business logic xác thực
│   ├── user.service.ts                 # Business logic quản lý người dùng
│   ├── token.service.ts                # JWT token management
│   ├── password.service.ts             # Hash/verify password
│   └── email.service.ts                # Gửi email reset password
├── controllers/
│   ├── auth.controller.ts              # Xử lý login/logout/refresh
│   └── user.controller.ts              # Xử lý CRUD user
├── repositories/
│   ├── user.repository.ts              # Thao tác bảng users
│   └── token.repository.ts             # Thao tác bảng refresh_tokens
├── middlewares/
│   ├── auth.middleware.ts              # JWT verification
│   └── role.middleware.ts              # Role authorization
└── validators/
    ├── auth.validator.ts               # Validate login/register
    └── user.validator.ts               # Validate user CRUD
```

### 1.3 API Endpoints

| Method | Endpoint | Mô tả | Auth | Role |
|--------|----------|-------|------|------|
| POST | `/api/auth/login` | Đăng nhập | ❌ | - |
| POST | `/api/auth/logout` | Đăng xuất | ✅ | Any |
| POST | `/api/auth/refresh` | Refresh token | ❌ | - |
| POST | `/api/auth/forgot-password` | Quên mật khẩu | ❌ | - |
| POST | `/api/auth/reset-password` | Đặt lại mật khẩu | ❌ | - |
| PUT | `/api/auth/change-password` | Đổi mật khẩu | ✅ | Any |
| GET | `/api/auth/me` | Lấy thông tin user hiện tại | ✅ | Any |
| GET | `/api/users` | Danh sách người dùng | ✅ | Admin |
| GET | `/api/users/:id` | Chi tiết người dùng | ✅ | Admin |
| POST | `/api/users` | Tạo người dùng | ✅ | Admin |
| PUT | `/api/users/:id` | Cập nhật người dùng | ✅ | Admin |
| DELETE | `/api/users/:id` | Xóa người dùng | ✅ | Admin |
| PATCH | `/api/users/:id/toggle-lock` | Khóa/mở khóa | ✅ | Admin |
| GET | `/api/users/login-history` | Lịch sử đăng nhập | ✅ | Admin |

### 1.4 Database Schema

```sql
-- Bảng người dùng
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    role VARCHAR(50) NOT NULL DEFAULT 'viewer' CHECK (role IN ('admin', 'viewer')),
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'locked', 'inactive')),
    
    -- Password reset
    reset_token VARCHAR(255),
    reset_token_expires TIMESTAMP WITH TIME ZONE,
    
    -- Login attempts
    login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMP WITH TIME ZONE,
    
    -- Token version for revocation
    token_version INTEGER DEFAULT 0,
    
    -- Metadata
    last_login_at TIMESTAMP WITH TIME ZONE,
    last_login_ip VARCHAR(45),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);

-- Bảng refresh tokens
CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_revoked BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Metadata
    ip_address VARCHAR(45),
    user_agent TEXT
);

-- Index
CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token_hash ON refresh_tokens(token_hash);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);

-- Bảng lịch sử đăng nhập
CREATE TABLE login_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    username VARCHAR(100),                    -- Lưu lại phòng trường hợp user bị xóa
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    status VARCHAR(50) NOT NULL CHECK (status IN ('success', 'failed_password', 'failed_locked', 'failed_inactive')),
    failure_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index
CREATE INDEX idx_login_history_user_id ON login_history(user_id);
CREATE INDEX idx_login_history_created_at ON login_history(created_at DESC);
CREATE INDEX idx_login_history_status ON login_history(status);

-- Trigger cập nhật updated_at
CREATE OR REPLACE FUNCTION update_users_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_users_updated_at();
```

---

## 2. Trình tự triển khai (Dependencies)

### Phase 1: Core Auth (Ngày 1-2)
```
password.service.ts (bcrypt)
    ↓
token.service.ts (JWT)
    ↓
user.repository.ts
    ↓
auth.service.ts
```

### Phase 2: Middleware (Ngày 3)
```
auth.middleware.ts
    ↓
role.middleware.ts
    ↓
Integration with Express routes
```

### Phase 3: API Layer (Ngày 4)
```
auth.validator.ts + user.validator.ts
    ↓
auth.controller.ts + user.controller.ts
    ↓
auth.routes.ts + user.routes.ts
```

### Phase 4: Frontend (Ngày 5-6)
```
LoginForm.tsx
    ↓
ProtectedRoute.tsx + AuthGuard.tsx
    ↓
UserList.tsx + UserForm.tsx
    ↓
ChangePasswordForm.tsx
    ↓
ForgotPasswordForm.tsx + ResetPasswordForm.tsx
```

### Phase 5: Testing (Ngày 7)
```
Unit Tests → Integration Tests → E2E Tests
```

---

## 3. Files/Modules sẽ tạo

### Backend Files
```
server/src/
├── services/
│   ├── auth.service.ts                 # Login, logout, refresh
│   ├── user.service.ts                 # CRUD user
│   ├── token.service.ts                # JWT generate/verify
│   ├── password.service.ts             # Bcrypt hash/verify
│   └── email.service.ts                # Send reset email
├── controllers/
│   ├── auth.controller.ts              # Auth endpoints
│   └── user.controller.ts              # User endpoints
├── repositories/
│   ├── user.repository.ts              # User queries
│   └── token.repository.ts             # Token queries
├── middlewares/
│   ├── auth.middleware.ts              # JWT verification
│   └── role.middleware.ts              # Role check
├── validators/
│   ├── auth.validator.ts               # Login/register schema
│   └── user.validator.ts               # User CRUD schema
├── routes/
│   ├── auth.routes.ts                  # /api/auth/*
│   └── user.routes.ts                  # /api/users/*
├── types/
│   └── auth.types.ts                   # TypeScript interfaces
└── utils/
    └── token.utils.ts                  # Token helpers
```

### Frontend Files
```
client/src/
├── components/
│   ├── auth/
│   │   ├── LoginForm.tsx
│   │   ├── ForgotPasswordForm.tsx
│   │   ├── ResetPasswordForm.tsx
│   │   ├── ChangePasswordForm.tsx
│   │   └── ProtectedRoute.tsx
│   ├── user/
│   │   ├── UserList.tsx
│   │   ├── UserForm.tsx
│   │   ├── UserCard.tsx
│   │   └── UserProfile.tsx
│   └── ui/
│       ├── AuthGuard.tsx
│       └── RoleBadge.tsx
├── hooks/
│   ├── useAuth.ts                      # Hook authentication
│   ├── useUser.ts                      # Hook quản lý user
│   └── usePermissions.ts               # Hook kiểm tra quyền
├── services/
│   ├── auth.api.ts                     # Auth API calls
│   └── user.api.ts                     # User API calls
├── contexts/
│   └── AuthContext.tsx                  # Auth context provider
└── pages/
    ├── login.tsx                       # Trang đăng nhập
    ├── forgot-password.tsx             # Trang quên mật khẩu
    ├── reset-password.tsx              # Trang đặt lại mật khẩu
    └── admin/
        └── users.tsx                   # Trang quản lý người dùng
```

### Database Files
```
database/
├── migrations/
│   └── 000_create_users_and_tokens.sql
└── seeds/
    └── 000_default_admin.sql           # Tạo admin mặc định
```

---

## 4. Test Plan

### 4.1 Unit Tests

#### password.service.ts
```typescript
describe('PasswordService', () => {
  describe('hash', () => {
    it('should hash password with bcrypt');
    it('should use 10 salt rounds');
    it('should produce different hashes for same password');
  });

  describe('verify', () => {
    it('should return true for correct password');
    it('should return false for incorrect password');
  });
});
```

#### token.service.ts
```typescript
describe('TokenService', () => {
  describe('generateAccessToken', () => {
    it('should generate valid JWT');
    it('should include userId, username, role');
    it('should set correct expiry (15 min)');
  });

  describe('generateRefreshToken', () => {
    it('should generate valid token');
    it('should set correct expiry (7 days)');
  });

  describe('verifyAccessToken', () => {
    it('should verify valid token');
    it('should throw error for expired token');
    it('should throw error for invalid signature');
  });
});
```

#### auth.service.ts
```typescript
describe('AuthService', () => {
  describe('login', () => {
    it('should return tokens for valid credentials');
    it('should throw error for invalid username');
    it('should throw error for invalid password');
    it('should throw error for locked account');
    it('should increment login attempts on failure');
    it('should lock account after 5 failed attempts');
    it('should reset login attempts on success');
  });

  describe('refreshToken', () => {
    it('should return new access token');
    it('should throw error for revoked token');
    it('should throw error for expired token');
  });

  describe('logout', () => {
    it('should revoke refresh token');
  });
});
```

#### user.service.ts
```typescript
describe('UserService', () => {
  describe('create', () => {
    it('should create user with hashed password');
    it('should throw error for duplicate username');
    it('should throw error for duplicate email');
  });

  describe('update', () => {
    it('should update user info');
    it('should not update password directly');
  });

  describe('toggleLock', () => {
    it('should lock user');
    it('should unlock user');
    it('should reset login attempts when unlocking');
  });
});
```

### 4.2 Integration Tests

```typescript
describe('Auth API', () => {
  describe('POST /api/auth/login', () => {
    it('should login and return 200 with tokens');
    it('should return 401 for invalid credentials');
    it('should return 403 for locked account');
  });

  describe('POST /api/auth/refresh', () => {
    it('should refresh and return new access token');
    it('should return 401 for revoked token');
  });

  describe('POST /api/auth/logout', () => {
    it('should logout and revoke token');
  });
});

describe('User API', () => {
  describe('GET /api/users', () => {
    it('should return users for admin');
    it('should return 403 for viewer');
  });

  describe('POST /api/users', () => {
    it('should create user for admin');
    it('should return 403 for viewer');
    it('should return 409 for duplicate username');
  });
});
```

### 4.3 E2E Tests

```typescript
describe('Auth E2E', () => {
  it('should complete full login flow');
  it('should handle token refresh automatically');
  it('should logout and revoke tokens');
  it('should enforce role-based access');
  it('should lock account after failed attempts');
  it('should reset password via email');
});
```

### 4.4 Test Coverage Targets

| File | Target Coverage |
|------|----------------|
| password.service.ts | 100% |
| token.service.ts | 100% |
| auth.service.ts | 95% |
| user.service.ts | 90% |
| auth.middleware.ts | 95% |
| role.middleware.ts | 95% |
| Frontend components | 70% |

---

## 5. Technical Decisions

### 5.1 JWT Configuration
```javascript
// Access Token
{
  algorithm: 'HS256',
  expiresIn: '15m',
  issuer: 'webbackupmanager'
}

// Refresh Token
{
  algorithm: 'HS256',
  expiresIn: '7d', // or 30d with "Remember me"
  issuer: 'webbackupmanager'
}
```

### 5.2 Password Hashing
- **Algorithm:** bcrypt
- **Salt Rounds:** 10
- **Library:** `bcryptjs` (pure JavaScript, no native dependencies)

### 5.3 Token Storage Strategy
- **Access Token:** Client memory (React state/context) - NOT localStorage
- **Refresh Token:** HttpOnly cookie (production) or localStorage (development)
- **Token Blacklist:** Redis with TTL matching token expiry

### 5.4 Rate Limiting
- **Login endpoint:** 5 attempts per 15 minutes per IP
- **Password reset:** 3 requests per hour per email
- **General API:** 100 requests per 15 minutes per IP

### 5.5 Email Templates
```javascript
// Reset Password Email
{
  subject: '[WebBackupManager] Đặt lại mật khẩu',
  html: `
    <h2>Đặt lại mật khẩu</h2>
    <p>Xin chào {{fullName}},</p>
    <p>Bạn đã yêu cầu đặt lại mật khẩu. Click vào link bên dưới:</p>
    <a href="{{resetLink}}">Đặt lại mật khẩu</a>
    <p>Link này sẽ hết hạn sau 1 giờ.</p>
    <p>Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.</p>
  `
}
```

---

## 6. Risk Mitigation

| Risk | Mitigation |
|------|------------|
| JWT secret leaked | Rotate secret periodically, use strong random secret |
| Brute force attack | Rate limiting, account lockout, CAPTCHA for repeated failures |
| Token stolen | Short-lived access token, HttpOnly cookies, token rotation |
| Password hash cracked | Bcrypt with high salt rounds, enforce strong password policy |
| Email hijacking | HTTPS for reset links, one-time use tokens, short expiry |
