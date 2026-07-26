# Plan 05: Phục hồi dữ liệu (Restore)

> **Backend Framework:** Express.js - Xem [00-express-architecture.md](./00-express-architecture.md) cho kiến trúc tổng thể.

## 1. Kiến trúc

### 1.1 Components (Frontend)

```
src/
├── components/
│   ├── restore/
│   │   ├── RestoreForm.tsx             # Form chọn file backup + CSDL đích
│   │   ├── RestoreConfirmation.tsx     # Xác nhận 2 bước
│   │   ├── RestoreProgress.tsx         # Tiến trình restore
│   │   ├── RestoreLog.tsx              # Log chi tiết quá trình restore
│   │   ├── RestoreHistory.tsx          # Lịch sử restore
│   │   └── SafetySnapshotInfo.tsx      # Thông tin bản backup an toàn
│   └── ui/
│       ├── StepIndicator.tsx           # Hiển thị các bước (1, 2, 3)
│       ├── LogViewer.tsx               # Hiển thị log realtime
│       └── CodeBlock.tsx               # Hiển thị code/command
```

### 1.2 Services (Backend)

```
src/
├── services/
│   ├── restore.service.ts              # Business logic restore
│   ├── safety-snapshot.service.ts      # Tạo bản backup an toàn
│   ├── restore-executor.service.ts     # Thực hiện restore (pg_restore, mysql, mongorestore)
│   ├── decompress.service.ts           # Giải nén file
│   └── s3-download.service.ts          # Tải file từ S3
├── controllers/
│   └── restore.controller.ts           # Xử lý request/response
├── repositories/
│   └── restore.repository.ts           # Thao tác database
├── workers/
│   └── restore.worker.ts              # Background job worker
└── validators/
    └── restore.validator.ts            # Validate input
```

### 1.3 API Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/api/restores` | Tạo yêu cầu restore |
| GET | `/api/restores/:id` | Lấy thông tin restore |
| GET | `/api/restores/:id/progress` | Lấy tiến trình restore (SSE) |
| GET | `/api/restores/:id/logs` | Lấy log chi tiết |
| POST | `/api/restores/:id/cancel` | Hủy restore |
| GET | `/api/restores/history` | Lịch sử restore |

### 1.4 Database Schema

```sql
-- Bảng lưu thông tin restore
CREATE TABLE restores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Source
    backup_id UUID NOT NULL REFERENCES backups(id),
    source_connection_id UUID NOT NULL REFERENCES database_connections(id),
    
    -- Target
    target_connection_id UUID NOT NULL REFERENCES database_connections(id),
    target_database_name VARCHAR(255) NOT NULL,
    
    -- Safety snapshot
    safety_snapshot_id UUID REFERENCES backups(id),
    safety_snapshot_created BOOLEAN DEFAULT false,
    
    -- Status
    status VARCHAR(50) NOT NULL DEFAULT 'pending' 
        CHECK (status IN ('pending', 'downloading', 'decompressing', 'creating_safety_snapshot', 'restoring', 'completed', 'failed', 'cancelled')),
    
    -- Progress
    progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
    current_stage VARCHAR(100),
    
    -- Timing
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    duration_seconds INTEGER,
    
    -- Error handling
    error_message TEXT,
    error_details JSONB,
    
    -- Metadata
    restored_by VARCHAR(255),                   # User who initiated restore
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index cho truy vấn
CREATE INDEX idx_restores_backup_id ON restores(backup_id);
CREATE INDEX idx_restores_target_connection_id ON restores(target_connection_id);
CREATE INDEX idx_restores_status ON restores(status);
CREATE INDEX idx_restores_created_at ON restores(created_at DESC);

-- Trigger tự động cập nhật updated_at
CREATE OR REPLACE FUNCTION update_restores_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_restores_updated_at
    BEFORE UPDATE ON restores
    FOR EACH ROW
    EXECUTE FUNCTION update_restores_updated_at();

-- Bảng lưu log chi tiết quá trình restore
CREATE TABLE restore_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restore_id UUID NOT NULL REFERENCES restores(id) ON DELETE CASCADE,
    
    level VARCHAR(20) NOT NULL CHECK (level IN ('info', 'warning', 'error', 'debug')),
    stage VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    details JSONB,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index cho truy vấn log
CREATE INDEX idx_restore_logs_restore_id ON restore_logs(restore_id);
CREATE INDEX idx_restore_logs_created_at ON restore_logs(created_at);
```

---

## 2. Trình tự triển khai (Dependencies)

### Phase 1: Core Services (Ngày 1-3)
```
s3-download.service.ts
    ↓
decompress.service.ts
    ↓
safety-snapshot.service.ts
    ↓
restore-executor.service.ts
    ↓
restore.service.ts
```

### Phase 2: Background Worker (Ngày 4)
```
restore.worker.ts
    ↓
Job Queue integration
    ↓
Progress & Log events
```

### Phase 3: API Layer (Ngày 5)
```
restore.validator.ts
    ↓
restore.controller.ts
    ↓
restore.routes.ts
```

### Phase 4: Frontend (Ngày 6-8)
```
RestoreForm.tsx
    ↓
RestoreConfirmation.tsx (Step 1 & 2)
    ↓
SafetySnapshotInfo.tsx
    ↓
RestoreProgress.tsx
    ↓
LogViewer.tsx
    ↓
RestoreLog.tsx
    ↓
RestoreHistory.tsx
```

### Phase 5: Testing (Ngày 9-10)
```
Unit Tests → Integration Tests → E2E Tests
```

---

## 3. Files/Modules sẽ tạo

### Backend Files
```
src/
├── services/
│   ├── restore.service.ts              # Main business logic
│   ├── safety-snapshot.service.ts      # Safety snapshot creation
│   ├── restore-executor.service.ts     # Restore execution
│   ├── decompress.service.ts           # File decompression
│   └── s3-download.service.ts          # S3 file download
├── controllers/
│   └── restore.controller.ts           # HTTP handlers
├── repositories/
│   └── restore.repository.ts           # Database queries
├── workers/
│   └── restore.worker.ts               # Background job processor
├── validators/
│   └── restore.validator.ts            # Input validation
├── routes/
│   └── restore.routes.ts              # API routes
├── types/
│   └── restore.types.ts               # TypeScript interfaces
└── utils/
    ├── restore-command.utils.ts        # Generate restore commands
    └── log.utils.ts                    # Logging helpers
```

### Frontend Files
```
src/
├── components/
│   ├── restore/
│   │   ├── RestoreForm.tsx
│   │   ├── RestoreConfirmation.tsx
│   │   ├── RestoreProgress.tsx
│   │   ├── RestoreLog.tsx
│   │   ├── RestoreHistory.tsx
│   │   └── SafetySnapshotInfo.tsx
│   └── ui/
│       ├── StepIndicator.tsx
│       ├── LogViewer.tsx
│       └── CodeBlock.tsx
├── hooks/
│   ├── useRestore.ts                   # Hook tạo restore
│   ├── useRestoreProgress.ts           # Hook theo dõi tiến trình
│   ├── useRestoreLogs.ts               # Hook xem log
│   └── useRestoreHistory.ts            # Hook lịch sử
├── services/
│   └── restore.api.ts                  # API calls
└── pages/
    └── restore/
        ├── index.tsx                   # Trang tạo restore
        ├── [id].tsx                    # Chi tiết restore
        └── history.tsx                 # Lịch sử restore
```

### Database Files
```
database/
├── migrations/
│   └── 005_create_restores_and_logs.sql
└── seeds/
    └── (không cần seed data)
```

---

## 4. Test Plan

### 4.1 Unit Tests

#### safety-snapshot.service.ts
```typescript
describe('SafetySnapshotService', () => {
  describe('createSnapshot', () => {
    it('should create backup of target database');
    it('should use same dump method as backup service');
    it('should upload to S3 with safety_snapshot suffix');
    it('should throw error if dump fails');
  });

  describe('verifySnapshot', () => {
    it('should verify snapshot file exists on S3');
    it('should verify snapshot file size > 0');
    it('should throw error if verification fails');
  });
});
```

#### restore-executor.service.ts
```typescript
describe('RestoreExecutorService', () => {
  describe('restorePostgreSQL', () => {
    it('should generate correct pg_restore command');
    it('should handle custom format dump');
    it('should handle plain SQL dump');
  });

  describe('restoreMySQL', () => {
    it('should generate correct mysql command');
    it('should handle large dump files');
  });

  describe('restoreMongoDB', () => {
    it('should generate correct mongorestore command');
    it('should handle authentication');
  });
});
```

#### restore.service.ts
```typescript
describe('RestoreService', () => {
  describe('createRestore', () => {
    it('should validate source and target are same database type');
    it('should throw error if backup not found');
    it('should throw error if target connection not found');
    it('should create restore job and return job ID');
  });

  describe('processRestore', () => {
    it('should execute full restore pipeline');
    it('should create safety snapshot before restore');
    it('should update progress at each stage');
    it('should log all operations');
    it('should handle errors at each stage');
  });

  describe('validateConfirmation', () => {
    it('should validate target database name matches');
    it('should throw error if names do not match');
  });
});
```

### 4.2 Integration Tests

```typescript
describe('Restore API', () => {
  describe('POST /api/restores', () => {
    it('should create restore job and return 202');
    it('should return 400 for mismatched database types');
    it('should return 404 for non-existent backup');
  });

  describe('GET /api/restores/:id/progress', () => {
    it('should stream progress events via SSE');
    it('should include stage information');
  });

  describe('GET /api/restores/:id/logs', () => {
    it('should return paginated logs');
    it('should filter by log level');
  });

  describe('POST /api/restores/:id/cancel', () => {
    it('should cancel running restore');
    it('should cleanup temp files');
  });
});
```

### 4.3 E2E Tests

```typescript
describe('Restore E2E', () => {
  it('should complete full restore workflow for PostgreSQL');
  it('should complete full restore workflow for MySQL');
  it('should complete full restore workflow for MongoDB');
  it('should create safety snapshot before restore');
  it('should show real-time progress and logs');
  it('should handle restore cancellation');
  it('should prevent restore with wrong confirmation');
});
```

### 4.4 Safety Tests

```typescript
describe('Restore Safety', () => {
  it('should not proceed without safety snapshot');
  it('should not proceed without 2-step confirmation');
  it('should not allow restore to different database type');
  it('should keep safety snapshot after restore completes');
});
```

### 4.5 Test Coverage Targets

| File | Target Coverage |
|------|----------------|
| safety-snapshot.service.ts | 95% |
| restore-executor.service.ts | 90% |
| restore.service.ts | 90% |
| restore.worker.ts | 85% |
| Frontend components | 70% |

---

## 5. Technical Decisions

### 5.1 Backend Framework
- **Chosen:** Express.js 4.x
- **Reason:** Lightweight, flexible, large ecosystem
- **Pattern:** Controller → Service → Repository
- **Validation:** Joi schema validation
- **Error Handling:** Centralized error middleware

### 5.2 Restore Commands

#### PostgreSQL
```bash
# For custom format dump
pg_restore -h {host} -p {port} -U {username} -d {database} \
  --clean \
  --if-exists \
  --no-owner \
  {dump_file}

# For plain SQL dump
psql -h {host} -p {port} -U {username} -d {database} \
  -f {dump_file}
```

#### MySQL
```bash
mysql -h {host} -P {port} -u {username} -p{password} \
  {database} < {dump_file}
```

#### MongoDB
```bash
mongorestore --host {host} --port {port} \
  --username {username} --password {password} \
  --db {database} \
  --drop \
  {dump_directory}
```

### 5.2 Safety Snapshot Naming
```
{database_name}_safety_snapshot_{YYYY-MM-DD_HH-mm-ss}.dump.gz
```

### 5.3 Log Levels
- `info`: Normal operations (start, progress, complete)
- `warning`: Non-critical issues (retry, fallback)
- `error`: Failures requiring attention
- `debug`: Detailed technical information

### 5.4 Progress Stages
```typescript
enum RestoreStage {
  DOWNLOADING = 'downloading',           // 0-30%
  DECOMPRESSING = 'decompressing',       // 30-50%
  CREATING_SAFETY_SNAPSHOT = 'creating_safety_snapshot',  // 50-70%
  RESTORING = 'restoring',               // 70-100%
}
```

---

## 6. Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Restore overwrites production data | 2-step confirmation + safety snapshot |
| Safety snapshot fails | Stop restore process, alert user |
| Restore corrupts database | Keep safety snapshot for rollback |
| Large file download timeout | Use streaming, retry mechanism |
| Restore command fails | Detailed error logging, retry with backoff |
