# Plan 01: Quản lý kết nối cơ sở dữ liệu

> **Backend Framework:** Express.js - Xem [00-express-architecture.md](./00-express-architecture.md) cho kiến trúc tổng thể.

## 1. Kiến trúc

### 1.1 Components (Frontend)

```
src/
├── components/
│   ├── db-connection/
│   │   ├── ConnectionList.tsx          # Danh sách kết nối CSDL
│   │   ├── ConnectionForm.tsx          # Form thêm/sửa kết nối
│   │   ├── ConnectionCard.tsx          # Card hiển thị thông tin kết nối
│   │   ├── TestConnectionButton.tsx    # Nút kiểm tra kết nối
│   │   └── ConnectionDetail.tsx        # Chi tiết kết nối (dung lượng)
│   └── ui/
│       ├── AlertDialog.tsx             # Dialog xác nhận xóa
│       └── StatusBadge.tsx             # Badge trạng thái kết nối
```

### 1.2 Services (Backend)

```
src/
├── services/
│   ├── connection.service.ts           # Business logic quản lý kết nối
│   ├── encryption.service.ts           # Mã hóa/giải mã AES-256-GCM
│   └── database-tester.service.ts      # Kiểm tra kết nối CSDL
├── controllers/
│   └── connection.controller.ts        # Xử lý request/response
├── repositories/
│   └── connection.repository.ts        # Thao tác database
└── validators/
    └── connection.validator.ts         # Validate input
```

### 1.3 API Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/connections` | Lấy danh sách kết nối |
| GET | `/api/connections/:id` | Lấy chi tiết kết nối |
| POST | `/api/connections` | Tạo kết nối mới |
| PUT | `/api/connections/:id` | Cập nhật kết nối |
| DELETE | `/api/connections/:id` | Xóa kết nối |
| POST | `/api/connections/:id/test` | Kiểm tra kết nối |
| GET | `/api/connections/:id/stats` | Lấy thống kê dung lượng |

### 1.4 Database Schema

```sql
-- Bảng lưu thông tin kết nối CSDL
CREATE TABLE database_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('postgresql', 'mysql', 'mongodb')),
    host VARCHAR(255) NOT NULL,
    port INTEGER NOT NULL CHECK (port > 0 AND port <= 65535),
    username VARCHAR(255) NOT NULL,
    password_encrypted TEXT NOT NULL,           -- Mã hóa AES-256-GCM
    database_name VARCHAR(255) NOT NULL,
    encryption_iv VARCHAR(32) NOT NULL,        -- Initialization Vector
    encryption_tag VARCHAR(32) NOT NULL,       -- Authentication Tag
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'error')),
    last_tested_at TIMESTAMP WITH TIME ZONE,
    last_test_status VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(host, port, database_name)
);

-- Index cho tìm kiếm
CREATE INDEX idx_connections_type ON database_connections(type);
CREATE INDEX idx_connections_status ON database_connections(status);
```

---

## 2. Trình tự triển khai (Dependencies)

### Phase 1: Foundation (Ngày 1-2)
```
encryption.service.ts
    ↓
connection.repository.ts
    ↓
connection.service.ts
```

### Phase 2: API Layer (Ngày 3)
```
connection.validator.ts
    ↓
connection.controller.ts
    ↓
API Routes
```

### Phase 3: Frontend (Ngày 4-5)
```
ConnectionCard.tsx
    ↓
ConnectionList.tsx
    ↓
TestConnectionButton.tsx
    ↓
ConnectionForm.tsx
    ↓
AlertDialog.tsx (reuse)
```

### Phase 4: Testing (Ngày 6)
```
Unit Tests → Integration Tests → E2E Tests
```

---

## 3. Files/Modules sẽ tạo

### Backend Files
```
src/
├── services/
│   ├── encryption.service.ts           # Mã hóa AES-256-GCM
│   ├── connection.service.ts           # Business logic
│   └── database-tester.service.ts      # Test connection
├── controllers/
│   └── connection.controller.ts        # HTTP handlers
├── repositories/
│   └── connection.repository.ts        # Database queries
├── validators/
│   └── connection.validator.ts         # Input validation
├── routes/
│   └── connection.routes.ts            # API routes
├── types/
│   └── connection.types.ts             # TypeScript interfaces
└── utils/
    └── crypto.utils.ts                 # Crypto helpers
```

### Frontend Files
```
src/
├── components/
│   ├── db-connection/
│   │   ├── ConnectionList.tsx
│   │   ├── ConnectionForm.tsx
│   │   ├── ConnectionCard.tsx
│   │   ├── TestConnectionButton.tsx
│   │   └── ConnectionDetail.tsx
│   └── ui/
│       ├── AlertDialog.tsx
│       └── StatusBadge.tsx
├── hooks/
│   ├── useConnections.ts               # Hook quản lý connections
│   └── useTestConnection.ts            # Hook test connection
├── services/
│   └── connection.api.ts               # API calls
└── pages/
    └── connections/
        ├── index.tsx                    # Danh sách kết nối
        └── [id].tsx                     # Chi tiết kết nối
```

### Database Files
```
database/
├── migrations/
│   └── 001_create_database_connections.sql
└── seeds/
    └── 001_sample_connections.sql
```

---

## 4. Test Plan

### 4.1 Unit Tests

#### encryption.service.ts
```typescript
describe('EncryptionService', () => {
  describe('encrypt', () => {
    it('should encrypt plaintext successfully');
    it('should return different ciphertext for same plaintext (different IV)');
    it('should handle empty string');
    it('should handle special characters');
  });

  describe('decrypt', () => {
    it('should decrypt ciphertext successfully');
    it('should throw error for invalid ciphertext');
    it('should throw error for tampered authentication tag');
  });
});
```

#### connection.service.ts
```typescript
describe('ConnectionService', () => {
  describe('create', () => {
    it('should create connection with encrypted password');
    it('should throw error for duplicate connection');
    it('should validate required fields');
  });

  describe('update', () => {
    it('should update connection successfully');
    it('should re-encrypt password if changed');
    it('should throw error if connection not found');
  });

  describe('delete', () => {
    it('should delete connection successfully');
    it('should throw error if connection has running backups');
    it('should throw error if connection has scheduled backups');
  });
});
```

#### database-tester.service.ts
```typescript
describe('DatabaseTesterService', () => {
  describe('testConnection', () => {
    it('should return success for valid PostgreSQL connection');
    it('should return success for valid MySQL connection');
    it('should return success for valid MongoDB connection');
    it('should return error for invalid credentials');
    it('should return error for unreachable host');
    it('should timeout after 30 seconds');
  });
});
```

### 4.2 Integration Tests

```typescript
describe('Connection API', () => {
  describe('POST /api/connections', () => {
    it('should create connection and return 201');
    it('should return 400 for invalid input');
    it('should return 409 for duplicate connection');
  });

  describe('POST /api/connections/:id/test', () => {
    it('should test connection and return result');
    it('should return 404 for non-existent connection');
  });

  describe('DELETE /api/connections/:id', () => {
    it('should delete connection and return 200');
    it('should return 404 for non-existent connection');
  });
});
```

### 4.3 E2E Tests

```typescript
describe('Connection Management E2E', () => {
  it('should create, test, and delete connection');
  it('should display connection list with stats');
  it('should show error for invalid connection');
  it('should prevent deletion of connection with backups');
});
```

### 4.4 Test Coverage Targets

| File | Target Coverage |
|------|----------------|
| encryption.service.ts | 100% |
| connection.service.ts | 90% |
| database-tester.service.ts | 85% |
| connection.controller.ts | 80% |
| Frontend components | 70% |

---

## 5. Technical Decisions

### 5.1 Encryption Algorithm
- **Chosen:** AES-256-GCM
- **Reason:** Provides both confidentiality and authentication
- **Key Storage:** Environment variable `ENCRYPTION_KEY`
- **IV Generation:** Random 16 bytes for each encryption

### 5.2 Backend Framework
- **Chosen:** Express.js 4.x
- **Reason:** Lightweight, flexible, large ecosystem
- **Pattern:** Controller → Service → Repository
- **Validation:** Joi schema validation
- **Error Handling:** Centralized error middleware

### 5.3 Database Choice
- **Chosen:** PostgreSQL
- **Reason:** Better support for UUID, JSON, and complex queries
- **Alternative:** MongoDB (if schema flexibility needed)

### 5.3 Connection Pooling
- **Library:** `pg` pool for PostgreSQL, `mysql2` pool for MySQL, `mongodb` native pool
- **Pool Size:** 5 connections per database type
- **Timeout:** 30 seconds for connection test

---

## 6. Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Encryption key leaked | Rotate key periodically, use AWS KMS in production |
| Connection test timeout | Implement circuit breaker pattern |
| Database migration failure | Rollback mechanism, backup before migration |
| Frontend state inconsistency | Use React Query for cache management |
