# Plan 02: Backup thủ công (Manual Backup)

> **Backend Framework:** Express.js - Xem [00-express-architecture.md](./00-express-architecture.md) cho kiến trúc tổng thể.

## 1. Kiến trúc

### 1.1 Components (Frontend)

```
src/
├── components/
│   ├── backup/
│   │   ├── BackupForm.tsx              # Form chọn CSDL để backup
│   │   ├── BackupProgress.tsx          # Hiển thị tiến trình backup
│   │   ├── BackupStatus.tsx            # Trạng thái backup (icon + text)
│   │   ├── BackupHistory.tsx           # Lịch sử backup thủ công
│   │   └── BackupCard.tsx              # Card hiển thị thông tin backup
│   └── ui/
│       ├── ProgressBar.tsx             # Progress bar tái sử dụng
│       └── StatusBadge.tsx             # Badge trạng thái
```

### 1.2 Services (Backend)

```
src/
├── services/
│   ├── backup.service.ts               # Business logic backup
│   ├── dump.service.ts                 # Dump dữ liệu (pg_dump, mysqldump, mongodump)
│   ├── compress.service.ts             # Nén file gzip
│   └── s3-upload.service.ts            # Upload lên S3
├── controllers/
│   └── backup.controller.ts            # Xử lý request/response
├── repositories/
│   └── backup.repository.ts            # Thao tác database
├── workers/
│   └── backup.worker.ts                # Background job worker
└── utils/
    ├── dump-command.utils.ts           # Tạo command dump
    └── file.utils.ts                   # File helpers
```

### 1.3 API Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | `/api/backups/manual` | Tạo backup thủ công |
| GET | `/api/backups/:id` | Lấy thông tin backup |
| GET | `/api/backups/:id/progress` | Lấy tiến trình backup (SSE/WebSocket) |
| POST | `/api/backups/:id/cancel` | Hủy backup |
| GET | `/api/backups/history` | Lấy lịch sử backup |
| GET | `/api/backups/history/:connectionId` | Lịch sử backup theo CSDL |

### 1.4 Database Schema

```sql
-- Bảng lưu thông tin backup
CREATE TABLE backups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID NOT NULL REFERENCES database_connections(id),
    type VARCHAR(50) NOT NULL CHECK (type IN ('manual', 'scheduled')),
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'dumping', 'compressing', 'uploading', 'completed', 'failed', 'cancelled')),
    
    -- File information
    file_name VARCHAR(500),
    file_size BIGINT,                           -- Kích thước file gốc (bytes)
    compressed_size BIGINT,                     -- Kích thước sau nén (bytes)
    s3_key VARCHAR(1000),                       # Đường dẫn trên S3
    s3_bucket VARCHAR(255),
    
    -- Progress tracking
    progress_percentage INTEGER DEFAULT 0 CHECK (progress_percentage >= 0 AND progress_percentage <= 100),
    current_stage VARCHAR(100),                 # 'dumping', 'compressing', 'uploading'
    
    -- Timing
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    duration_seconds INTEGER,
    
    -- Error handling
    error_message TEXT,
    error_details JSONB,
    
    -- Metadata
    dump_command TEXT,                          # Command đã chạy
    compression_ratio DECIMAL(5,2),             # Tỷ lệ nén (%)
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index cho truy vấn
CREATE INDEX idx_backups_connection_id ON backups(connection_id);
CREATE INDEX idx_backups_status ON backups(status);
CREATE INDEX idx_backups_type ON backups(type);
CREATE INDEX idx_backups_created_at ON backups(created_at DESC);

-- Trigger tự động cập nhật updated_at
CREATE OR REPLACE FUNCTION update_backups_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_backups_updated_at
    BEFORE UPDATE ON backups
    FOR EACH ROW
    EXECUTE FUNCTION update_backups_updated_at();
```

---

## 2. Trình tự triển khai (Dependencies)

### Phase 1: Core Services (Ngày 1-2)
```
dump-command.utils.ts
    ↓
dump.service.ts
    ↓
compress.service.ts
    ↓
s3-upload.service.ts
    ↓
backup.service.ts
```

### Phase 2: Background Worker (Ngày 3)
```
backup.worker.ts
    ↓
Job Queue (Bull/BullMQ)
    ↓
Progress Events (SSE/WebSocket)
```

### Phase 3: API Layer (Ngày 4)
```
backup.controller.ts
    ↓
backup.routes.ts
    ↓
Validation middleware
```

### Phase 4: Frontend (Ngày 5-7)
```
BackupCard.tsx
    ↓
BackupForm.tsx
    ↓
ProgressBar.tsx
    ↓
BackupProgress.tsx
    ↓
BackupStatus.tsx
    ↓
BackupHistory.tsx
```

### Phase 5: Testing (Ngày 8)
```
Unit Tests → Integration Tests → E2E Tests
```

---

## 3. Files/Modules sẽ tạo

### Backend Files
```
src/
├── services/
│   ├── backup.service.ts               # Main business logic
│   ├── dump.service.ts                 # Dump PostgreSQL/MySQL/MongoDB
│   ├── compress.service.ts             # Gzip compression
│   └── s3-upload.service.ts            # AWS S3 upload
├── controllers/
│   └── backup.controller.ts            # HTTP handlers
├── repositories/
│   └── backup.repository.ts            # Database queries
├── workers/
│   └── backup.worker.ts                # Background job processor
├── jobs/
│   └── backup.job.ts                   # Job definition
├── events/
│   └── backup.events.ts                # Event emitters
├── routes/
│   └── backup.routes.ts                # API routes
├── types/
│   └── backup.types.ts                 # TypeScript interfaces
├── utils/
│   ├── dump-command.utils.ts           # Generate dump commands
│   ├── file.utils.ts                   # File operations
│   └── progress.utils.ts               # Progress calculation
└── config/
    └── backup.config.ts                # Backup configuration
```

### Frontend Files
```
src/
├── components/
│   ├── backup/
│   │   ├── BackupForm.tsx
│   │   ├── BackupProgress.tsx
│   │   ├── BackupStatus.tsx
│   │   ├── BackupHistory.tsx
│   │   └── BackupCard.tsx
│   └── ui/
│       ├── ProgressBar.tsx
│       └── StatusBadge.tsx
├── hooks/
│   ├── useBackup.ts                    # Hook tạo backup
│   ├── useBackupProgress.ts            # Hook theo dõi tiến trình
│   └── useBackupHistory.ts             # Hook lịch sử backup
├── services/
│   └── backup.api.ts                   # API calls
└── pages/
    └── backup/
        ├── manual.tsx                   # Trang backup thủ công
        └── history.tsx                  # Trang lịch sử backup
```

### Database Files
```
database/
├── migrations/
│   └── 002_create_backups.sql
└── seeds/
    └── 002_sample_backups.sql
```

### Queue/Worker Files
```
src/
├── queue/
│   ├── backup.queue.ts                 # Bull queue setup
│   └── processors/
│       └── backup.processor.ts         # Job processor
└── workers/
    └── backup.worker.ts                # Worker process
```

---

## 4. Test Plan

### 4.1 Unit Tests

#### dump.service.ts
```typescript
describe('DumpService', () => {
  describe('dumpPostgreSQL', () => {
    it('should generate correct pg_dump command');
    it('should include all required parameters');
    it('should handle custom port');
    it('should handle SSL connection');
  });

  describe('dumpMySQL', () => {
    it('should generate correct mysqldump command');
    it('should handle special characters in password');
    it('should include single-transaction for consistency');
  });

  describe('dumpMongoDB', () => {
    it('should generate correct mongodump command');
    it('should handle authentication database');
    it('should handle replica set');
  });
});
```

#### compress.service.ts
```typescript
describe('CompressService', () => {
  describe('compressFile', () => {
    it('should compress file using gzip');
    it('should return compressed file path');
    it('should calculate compression ratio');
    it('should handle large files (>1GB)');
    it('should cleanup original file after compression');
  });
});
```

#### s3-upload.service.ts
```typescript
describe('S3UploadService', () => {
  describe('uploadFile', () => {
    it('should upload file to correct S3 path');
    it('should use streaming for large files');
    it('should return S3 key and bucket');
    it('should handle upload interruption');
    it('should retry on temporary failure');
  });

  describe('generateS3Key', () => {
    it('should generate correct path format');
    it('should include timestamp in filename');
    it('should include database name');
  });
});
```

#### backup.service.ts
```typescript
describe('BackupService', () => {
  describe('createManualBackup', () => {
    it('should create backup job and return job ID');
    it('should throw error if connection not found');
    it('should throw error if backup already running');
  });

  describe('processBackup', () => {
    it('should execute dump → compress → upload sequence');
    it('should update progress at each stage');
    it('should handle errors at each stage');
    it('should cleanup temp files on failure');
  });
});
```

### 4.2 Integration Tests

```typescript
describe('Backup API', () => {
  describe('POST /api/backups/manual', () => {
    it('should create backup job and return 202');
    it('should return 400 for invalid connection ID');
    it('should return 409 if backup already running');
  });

  describe('GET /api/backups/:id/progress', () => {
    it('should stream progress events via SSE');
    it('should return 404 for non-existent backup');
  });

  describe('POST /api/backups/:id/cancel', () => {
    it('should cancel running backup');
    it('should cleanup temp files');
    it('should return 400 if backup not running');
  });
});
```

### 4.3 E2E Tests

```typescript
describe('Manual Backup E2E', () => {
  it('should complete full backup workflow for PostgreSQL');
  it('should complete full backup workflow for MySQL');
  it('should complete full backup workflow for MongoDB');
  it('should show real-time progress updates');
  it('should handle backup cancellation');
  it('should display backup in history after completion');
});
```

### 4.4 Performance Tests

```typescript
describe('Backup Performance', () => {
  it('should handle 1GB database backup within 10 minutes');
  it('should not exceed 512MB RAM during backup');
  it('should support concurrent backups (max 3)');
});
```

### 4.5 Test Coverage Targets

| File | Target Coverage |
|------|----------------|
| dump.service.ts | 95% |
| compress.service.ts | 90% |
| s3-upload.service.ts | 85% |
| backup.service.ts | 90% |
| backup.worker.ts | 80% |
| Frontend components | 70% |

---

## 5. Technical Decisions

### 5.1 Backend Framework
- **Chosen:** Express.js 4.x
- **Reason:** Lightweight, flexible, large ecosystem
- **Pattern:** Controller → Service → Repository
- **Validation:** Joi schema validation
- **Error Handling:** Centralized error middleware

### 5.2 Background Job Processing
- **Library:** BullMQ with Redis
- **Reason:** Persistent jobs, retry mechanism, progress tracking
- **Concurrency:** Max 3 concurrent backups
- **Retry:** 3 attempts with exponential backoff

### 5.2 Progress Tracking
- **Technology:** Server-Sent Events (SSE)
- **Reason:** Simple, one-way communication, works with HTTP/2
- **Alternative:** WebSocket (if bidirectional needed)

### 5.3 File Streaming
- **Library:** Node.js streams (`fs.createReadStream`, `pipeline`)
- **Reason:** Memory efficient for large files
- **Buffer Size:** 64KB chunks

### 5.4 Dump Commands

#### PostgreSQL
```bash
pg_dump -h {host} -p {port} -U {username} -d {database} \
  --format=custom \
  --compress=0 \
  --file={output_path}
```

#### MySQL
```bash
mysqldump -h {host} -P {port} -u {username} -p{password} \
  --single-transaction \
  --routines \
  --triggers \
  {database} > {output_path}
```

#### MongoDB
```bash
mongodump --host {host} --port {port} \
  --username {username} --password {password} \
  --db {database} \
  --out {output_path}
```

---

## 6. Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Backup timeout | Set timeout per stage, cancel if exceeded |
| Server crash during backup | Use persistent job queue, resume on restart |
| Large file memory overflow | Use streaming throughout pipeline |
| S3 upload failure | Retry with exponential backoff, keep temp file |
| Dump command not found | Check tool availability on startup |
