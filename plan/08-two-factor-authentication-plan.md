# Plan 08: Xác thực 2FA (Two-Factor Authentication)

> **Backend Framework:** Express.js - Xem [00-express-architecture.md](./00-express-architecture.md) cho kiến trúc tổng thể.

## 1. Kiến trúc

### 1.1 Components (Frontend)

```
src/
├── components/
│   ├── auth/
│   │   ├── TwoFactorSetup.tsx            # Setup 2FA (QR code + verify)
│   │   ├── TwoFactorVerify.tsx           # Nhập mã TOTP khi login
│   │   ├── TwoFactorDisable.tsx          # Tắt 2FA (nhập mã để confirm)
│   │   └── BackupCodes.tsx               # Hiển thị/lưu backup codes
│   └── settings/
│       └── SecuritySettings.tsx          # Cài đặt bảo mật (2FA + password)
```

### 1.2 Services (Backend)

```
src/
├── services/
│   ├── two-factor.service.ts             # Logic 2FA (generate, verify, backup codes)
│   └── auth.service.ts                   # Cập nhật login flow với 2FA
├── controllers/
│   └── two-factor.controller.ts          # HTTP handlers
├── validators/
│   └── two-factor.validator.ts           # Validate input
└── types/
    └── two-factor.types.ts               # TypeScript interfaces
```

### 1.3 API Endpoints

| Method | Endpoint | Mô tả | Auth |
|--------|----------|-------|------|
| POST | `/api/auth/2fa/setup` | Bật 2FA, trả về QR code + backup codes | ✅ |
| POST | `/api/auth/2fa/verify` | Verify mã TOTP khi setup | ✅ |
| POST | `/api/auth/2fa/confirm` | Confirm 2FA sau khi setup | ✅ |
| DELETE | `/api/auth/2fa/disable` | Tắt 2FA (cần verify password + TOTP) | ✅ |
| GET | `/api/auth/2fa/status` | Kiểm tra trạng thái 2FA | ✅ |
| POST | `/api/auth/2fa/backup-codes/regenerate` | Tạo lại backup codes | ✅ |
| POST | `/api/auth/login/2fa` | Verify TOTP khi login (nếu 2FA enabled) | ❌ |

### 1.4 Database Schema

```sql
-- Bảng 2FA configuration
CREATE TABLE two_factor_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,

    -- TOTP secret (encrypted)
    secret_encrypted TEXT NOT NULL,
    encryption_iv VARCHAR(255) NOT NULL,
    encryption_tag VARCHAR(255) NOT NULL,

    -- Backup codes (hashed)
    backup_codes_hash TEXT[],

    -- Status
    is_enabled BOOLEAN DEFAULT false,
    enabled_at TIMESTAMP WITH TIME ZONE,
    last_used_at TIMESTAMP WITH TIME ZONE,

    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index
CREATE INDEX idx_two_factor_user_id ON two_factor_configs(user_id);

-- Trigger cập nhật updated_at
CREATE OR REPLACE FUNCTION update_two_factor_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_two_factor_updated_at
    BEFORE UPDATE ON two_factor_configs
    FOR EACH ROW
    EXECUTE FUNCTION update_two_factor_updated_at();

-- Thêm cột 2FA vào users table
ALTER TABLE users ADD COLUMN requires_2fa BOOLEAN DEFAULT false;
```

---

## 2. Flow Chi Tiết

### 2.1 Setup 2FA Flow

```
User click "Enable 2FA"
    ↓
POST /api/auth/2fa/setup
    ↓
Backend:
1. Generate TOTP secret (speakeasy)
2. Generate QR code URL (otpauth://...)
3. Generate 8 backup codes
4. Save secret + backup codes (encrypted/hashed) to DB
5. Return: { qrCodeUrl, backupCodes, secret }
    ↓
Frontend:
1. Hiển thị QR code (dùng qrcode.react)
2. User quét QR bằng Google Authenticator/Authy
3. User nhập mã TOTP từ app để verify
    ↓
POST /api/auth/2fa/verify
    ↓
Backend verify TOTP → Enable 2FA → Return success
    ↓
Frontend hiển thị backup codes (user PHẢI lưu lại)
```

### 2.2 Login with 2FA Flow

```
User nhập username + password
    ↓
POST /api/auth/login
    ↓
Backend:
1. Verify username/password ✓
2. Check user có 2FA enabled không?
   - Không → Return tokens (login thành công)
   - Có → Return { requires2fa: true, tempToken }
    ↓
Frontend:
- Nếu requires2fa → Hiển thị form nhập mã TOTP
    ↓
POST /api/auth/login/2fa
Body: { tempToken, totpCode }
    ↓
Backend:
1. Verify tempToken
2. Verify TOTP code
3. Return tokens (login thành công)
```

### 2.3 Backup Codes Flow

```
Khi login với TOTP:
- Nếu TOTP fail 3 lần → Cho phép dùng backup code
- Backup code chỉ dùng 1 lần (sau khi dùng → xóa)
- Hết backup codes → Phải disable + setup lại 2FA
```

---

## 3. Trình tự triển khai (Dependencies)

### Phase 1: Core 2FA Service (Ngày 1-2)
```
two-factor.types.ts
    ↓
two-factor.service.ts (speakeasy + qrcode)
    ↓
backup codes generator
```

### Phase 2: API Layer (Ngày 3)
```
two-factor.validator.ts
    ↓
two-factor.controller.ts
    ↓
Cập nhật auth.service.ts (login flow)
```

### Phase 3: Database (Ngày 3)
```
two_factor_configs table
    ↓
Cập nhật users table (requires_2fa)
```

### Phase 4: Frontend (Ngày 4-5)
```
TwoFactorSetup.tsx (QR code + verify)
    ↓
TwoFactorVerify.tsx (login form)
    ↓
BackupCodes.tsx (hiển thị codes)
    ↓
Cập nhật LoginPage.tsx
```

### Phase 5: Testing (Ngày 6)
```
Unit Tests → Integration Tests → Manual Testing
```

---

## 4. Dependencies

```bash
# Backend
npm install speakeasy qrcode
npm install @types/speakeasy @types/qrcode

# Frontend
npm install qrcode.react
```

---

## 5. Technical Decisions

### 5.1 TOTP Library
- **Chosen:** speakeasy
- **Reason:** Popular, well-maintained, supports TOTP/HOTP
- **Alternative:** otplib (nếu cần more features)

### 5.2 QR Code Generation
- **Backend:** Trả về `otpauth://` URL
- **Frontend:** Dùng `qrcode.react` để render QR

### 5.3 Secret Storage
- **Method:** AES-256-GCM (giống SMTP password)
- **Reuse:** encryption.service.ts

### 5.4 Backup Codes
- **Số lượng:** 8 codes
- **Format:** XXXX-XXXX (8 chars)
- **Storage:** Hash bcrypt trước khi lưu
- **Usage:** Mỗi code chỉ dùng 1 lần

### 5.5 Temp Token for 2FA Login
- **Purpose:** Liên kết login request với 2FA verification
- **Expiry:** 5 phút
- **JWT Claims:** `{ userId, purpose: '2fa' }`

---

## 6. Security Considerations

| Risk | Mitigation |
|------|------------|
| TOTP secret leaked | Encrypt AES-256-GCM, never log |
| Brute force TOTP | Rate limit: max 5 attempts per minute |
| Backup codes leaked | Hash bcrypt, show once only |
| Replay attack | TOTP has 30s window, backup codes are single-use |
| Lost authenticator | Use backup codes or contact admin |

---

## 7. Files/Modules sẽ tạo

### Backend Files
```
src/
├── services/
│   └── two-factor.service.ts
├── controllers/
│   └── two-factor.controller.ts
├── validators/
│   └── two-factor.validator.ts
├── types/
│   └── two-factor.types.ts
├── routes/
│   └── two-factor.routes.ts
└── database/
    └── models/
        └── TwoFactorConfig.ts
```

### Frontend Files
```
src/
├── components/
│   └── auth/
│       ├── TwoFactorSetup.tsx
│       ├── TwoFactorVerify.tsx
│       ├── TwoFactorDisable.tsx
│       └── BackupCodes.tsx
├── services/
│   └── twoFactorApi.ts
└── pages/
    └── LoginPage.tsx (cập nhật)
```

---

## 8. Test Plan

### 8.1 Unit Tests

#### two-factor.service.ts
```typescript
describe('TwoFactorService', () => {
  describe('generateSecret', () => {
    it('should generate TOTP secret');
    it('should generate QR code URL');
    it('should encrypt secret before save');
  });

  describe('verifyToken', () => {
    it('should verify valid TOTP code');
    it('should reject invalid TOTP code');
    it('should handle window tolerance (±1)');
  });

  describe('backupCodes', () => {
    it('should generate 8 backup codes');
    it('should hash codes before save');
    it('should verify and consume backup code');
    it('should reject used backup code');
  });
});
```

### 8.2 Integration Tests

```typescript
describe('2FA API', () => {
  describe('POST /api/auth/2fa/setup', () => {
    it('should return QR code URL and backup codes');
    it('should save encrypted secret');
  });

  describe('POST /api/auth/2fa/verify', () => {
    it('should enable 2FA with valid code');
    it('should reject invalid code');
  });

  describe('POST /api/auth/login/2fa', () => {
    it('should login with valid TOTP');
    it('should login with valid backup code');
    it('should reject after 5 failed attempts');
  });
});
```

---

## 9. Frontend UI

### 9.1 Setup 2FA Modal

```
┌─────────────────────────────────────────┐
│  🔐 Enable Two-Factor Authentication    │
├─────────────────────────────────────────┤
│                                         │
│  1. Scan QR Code                        │
│  ┌─────────────────────────────────┐   │
│  │         ▄▄▄▄▄▄▄▄▄▄▄            │   │
│  │         █ QR CODE █            │   │
│  │         █▄▄▄▄▄▄▄▄█            │   │
│  │         ▀▀▀▀▀▀▀▀▀▀▀            │   │
│  └─────────────────────────────────┘   │
│                                         │
│  Or enter manually:                     │
│  JBSWY3DPEHPK3PXP                      │
│                                         │
│  2. Enter verification code             │
│  ┌─────────────────────────────────┐   │
│  │  [______]                       │   │
│  └─────────────────────────────────┘   │
│                                         │
│  [Cancel]           [Verify & Enable]   │
└─────────────────────────────────────────┘
```

### 9.2 Backup Codes Display

```
┌─────────────────────────────────────────┐
│  ⚠️ Save Your Backup Codes              │
├─────────────────────────────────────────┤
│                                         │
│  These codes can be used to log in      │
│  if you lose access to your authenticator│
│                                         │
│  ┌──────────┬──────────┐               │
│  │ a1b2-c3d4 │ e5f6-g7h8 │               │
│  │ i9j0-k1l2 │ m3n4-o5p6 │               │
│  │ q7r8-s9t0 │ u1v2-w3x4 │               │
│  │ y5z6-a7b8 │ c9d0-e1f2 │               │
│  └──────────┴──────────┘               │
│                                         │
│  [Copy Codes]    [Download]             │
│                                         │
│  ⚠️ Each code can only be used once!    │
│                                         │
│  [I've saved my codes]                  │
└─────────────────────────────────────────┘
```

### 9.3 Login with 2FA

```
┌─────────────────────────────────────────┐
│  🔐 Two-Factor Verification             │
├─────────────────────────────────────────┤
│                                         │
│  Enter the 6-digit code from your      │
│  authenticator app                      │
│                                         │
│  ┌───┬───┬───┬───┬───┬───┐            │
│  │ 1 │ 2 │ 3 │ 4 │ 5 │ 6 │            │
│  └───┴───┴───┴───┴───┴───┘            │
│                                         │
│  [Verify]                               │
│                                         │
│  ─── OR USE BACKUP CODE ───            │
│                                         │
│  [Enter backup code________]            │
│                                         │
└─────────────────────────────────────────┘
```
