# Plan 04: Quản lý file backup trên MinIO (S3-compatible)

> **Backend Framework:** Express.js - Xem [00-express-architecture.md](./00-express-architecture.md) cho kiến trúc tổng thể.
> **Storage:** MinIO (self-hosted, S3-compatible object storage)

## 1. Kiến trúc

### 1.1 Components (Frontend)

```
src/
├── components/
│   ├── s3-files/
│   │   ├── FileList.tsx                # Danh sách file backup
│   │   ├── FileCard.tsx                # Card hiển thị file
│   │   ├── FileDetail.tsx              # Chi tiết file
│   │   ├── FileSearch.tsx              # Tìm kiếm file
│   │   ├── FileFilters.tsx             # Bộ lọc (CSDL, thời gian, trạng thái)
│   │   ├── StorageStats.tsx            # Thống kê dung lượng
│   │   └── StorageChart.tsx            # Biểu đồ dung lượng
│   └── ui/
│       ├── DataTable.tsx               # Bảng dữ liệu với phân trang
│       ├── DatePicker.tsx              # Chọn khoảng thời gian
│       └── ConfirmDialog.tsx           # Dialog xác nhận xóa
```

### 1.2 Services (Backend)

```
src/
├── services/
│   ├── s3.service.ts                   # Thao tác S3 (list, get, delete)
│   ├── file-metadata.service.ts        # Quản lý metadata file
│   ├── storage-stats.service.ts        # Thống kê dung lượng
│   └── presigned-url.service.ts        # Tạo presigned URL
├── controllers/
│   └── s3-file.controller.ts           # Xử lý request/response
├── repositories/
│   └── file-metadata.repository.ts     # Thao tác database
└── validators/
    └── s3-file.validator.ts            # Validate input
```

### 1.3 API Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/files` | Lấy danh sách file backup |
| GET | `/api/files/:id` | Lấy chi tiết file |
| GET | `/api/files/:id/download` | Tạo presigned URL để tải file |
| DELETE | `/api/files/:id` | Xóa file backup |
| GET | `/api/files/search` | Tìm kiếm file |
| GET | `/api/files/stats` | Thống kê dung lượng tổng |
| GET | `/api/files/stats/by-connection` | Thống kê theo CSDL |
| GET | `/api/files/stats/by-time` | Thống kê theo thời gian |

### 1.4 Database Schema

```sql
-- Bảng metadata file backup (mở rộng từ bảng backups)
-- Thêm các trường cần thiết cho quản lý file

-- View thống kê dung lượng theo CSDL
CREATE VIEW storage_stats_by_connection AS
SELECT 
    dc.id as connection_id,
    dc.name as connection_name,
    dc.type as database_type,
    COUNT(b.id) as total_backups,
    SUM(b.file_size) as total_original_size,
    SUM(b.compressed_size) as total_compressed_size,
    MAX(b.created_at) as last_backup_at
FROM database_connections dc
LEFT JOIN backups b ON dc.id = b.connection_id AND b.status = 'completed'
GROUP BY dc.id, dc.name, dc.type;

-- View thống kê dung lượng theo thời gian (theo ngày)
CREATE VIEW storage_stats_by_date AS
SELECT 
    DATE(created_at) as backup_date,
    COUNT(*) as backup_count,
    SUM(file_size) as total_original_size,
    SUM(compressed_size) as total_compressed_size
FROM backups
WHERE status = 'completed'
GROUP BY DATE(created_at)
ORDER BY backup_date DESC;

-- Function tính tổng dung lượng S3
CREATE OR REPLACE FUNCTION get_total_s3_storage()
RETURNS TABLE (
    total_backups BIGINT,
    total_original_size BIGINT,
    total_compressed_size BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*)::BIGINT,
        COALESCE(SUM(file_size), 0)::BIGINT,
        COALESCE(SUM(compressed_size), 0)::BIGINT
    FROM backups
    WHERE status = 'completed';
END;
$$ LANGUAGE plpgsql;
```

---

## 2. Trình tự triển khai (Dependencies)

### Phase 1: S3 Service (Ngày 1-2)
```
AWS SDK setup
    ↓
s3.service.ts (list, get, delete)
    ↓
presigned-url.service.ts
```

### Phase 2: Metadata & Stats (Ngày 3)
```
file-metadata.repository.ts
    ↓
file-metadata.service.ts
    ↓
storage-stats.service.ts
```

### Phase 3: API Layer (Ngày 4)
```
s3-file.validator.ts
    ↓
s3-file.controller.ts
    ↓
s3-file.routes.ts
```

### Phase 4: Frontend (Ngày 5-7)
```
FileCard.tsx
    ↓
FileList.tsx
    ↓
DataTable.tsx
    ↓
FileSearch.tsx + FileFilters.tsx
    ↓
StorageStats.tsx
    ↓
StorageChart.tsx
    ↓
FileDetail.tsx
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
│   ├── s3.service.ts                   # S3 operations
│   ├── file-metadata.service.ts        # File metadata management
│   ├── storage-stats.service.ts        # Storage statistics
│   └── presigned-url.service.ts        # Presigned URL generation
├── controllers/
│   └── s3-file.controller.ts           # HTTP handlers
├── repositories/
│   └── file-metadata.repository.ts     # Database queries
├── validators/
│   └── s3-file.validator.ts            # Input validation
├── routes/
│   └── s3-file.routes.ts              # API routes
├── types/
│   └── s3-file.types.ts               # TypeScript interfaces
└── utils/
    ├── s3.utils.ts                     # S3 helpers
    └── file-size.utils.ts              # File size formatting
```

### Frontend Files
```
src/
├── components/
│   ├── s3-files/
│   │   ├── FileList.tsx
│   │   ├── FileCard.tsx
│   │   ├── FileDetail.tsx
│   │   ├── FileSearch.tsx
│   │   ├── FileFilters.tsx
│   │   ├── StorageStats.tsx
│   │   └── StorageChart.tsx
│   └── ui/
│       ├── DataTable.tsx
│       ├── DatePicker.tsx
│       └── ConfirmDialog.tsx
├── hooks/
│   ├── useFiles.ts                     # Hook quản lý files
│   ├── useFileSearch.ts                # Hook tìm kiếm
│   ├── useStorageStats.ts              # Hook thống kê
│   └── usePresignedUrl.ts              # Hook tải file
├── services/
│   └── s3-file.api.ts                  # API calls
└── pages/
    └── files/
        ├── index.tsx                   # Danh sách file
        ├── [id].tsx                    # Chi tiết file
        └── stats.tsx                   # Thống kê dung lượng
```

### Database Files
```
database/
├── migrations/
│   └── 004_create_storage_stats_views.sql
└── seeds/
    └── (không cần seed data)
```

---

## 4. Test Plan

### 4.1 Unit Tests

#### s3.service.ts
```typescript
describe('S3Service', () => {
  describe('listFiles', () => {
    it('should list all files in bucket');
    it('should filter by prefix');
    it('should handle pagination');
    it('should handle empty bucket');
  });

  describe('getFileMetadata', () => {
    it('should return file metadata');
    it('should throw error for non-existent file');
  });

  describe('deleteFile', () => {
    it('should delete file from S3');
    it('should throw error for non-existent file');
    it('should handle delete failure');
  });

  describe('generatePresignedUrl', () => {
    it('should generate presigned URL with correct expiry');
    it('should include correct S3 key');
  });
});
```

#### storage-stats.service.ts
```typescript
describe('StorageStatsService', () => {
  describe('getTotalStats', () => {
    it('should return total backups, original size, compressed size');
    it('should handle empty database');
  });

  describe('getStatsByConnection', () => {
    it('should return stats grouped by connection');
    it('should include connection details');
  });

  describe('getStatsByDate', () => {
    it('should return stats grouped by date');
    it('should filter by date range');
    it('should handle date range with no data');
  });
});
```

#### presigned-url.service.ts
```typescript
describe('PresignedUrlService', () => {
  describe('generateDownloadUrl', () => {
    it('should generate valid presigned URL');
    it('should set correct expiry time (1 hour)');
    it('should throw error for invalid S3 key');
  });
});
```

### 4.2 Integration Tests

```typescript
describe('S3 Files API', () => {
  describe('GET /api/files', () => {
    it('should return paginated file list');
    it('should filter by connection_id');
    it('should filter by date range');
    it('should search by filename');
  });

  describe('GET /api/files/:id/download', () => {
    it('should return presigned URL');
    it('should return 404 for non-existent file');
  });

  describe('DELETE /api/files/:id', () => {
    it('should delete file and return 200');
    it('should return 404 for non-existent file');
    it('should return 409 if file is being used for restore');
  });

  describe('GET /api/files/stats', () => {
    it('should return total storage statistics');
  });
});
```

### 4.3 E2E Tests

```typescript
describe('S3 File Management E2E', () => {
  it('should display file list with pagination');
  it('should search and filter files');
  it('should download file via presigned URL');
  it('should delete file with confirmation');
  it('should display storage statistics and charts');
});
```

### 4.4 Test Coverage Targets

| File | Target Coverage |
|------|----------------|
| s3.service.ts | 90% |
| storage-stats.service.ts | 90% |
| presigned-url.service.ts | 95% |
| file-metadata.service.ts | 85% |
| Frontend components | 70% |

---

## 5. Technical Decisions

### 5.1 Backend Framework
- **Chosen:** Express.js 4.x
- **Reason:** Lightweight, flexible, large ecosystem
- **Pattern:** Controller → Service → Repository
- **Validation:** Joi schema validation
- **Error Handling:** Centralized error middleware

### 5.2 MinIO Client
- **Version:** AWS SDK v3 (`@aws-sdk/client-s3`) + MinIO-compatible endpoint
- **Reason:** MinIO is S3-compatible, use same SDK with custom endpoint
- **Streaming:** Use `@aws-sdk/lib-storage` for large file uploads
- **Config:** MINIO_ENDPOINT, MINIO_ACCESS_KEY, MINIO_SECRET_KEY, MINIO_BUCKET

### 5.2 Presigned URL
- **Expiry:** 1 hour (3600 seconds)
- **Method:** GET for download
- **Library:** `@aws-sdk/s3-request-presigner`

### 5.3 Pagination
- **Strategy:** Cursor-based pagination for S3, offset-based for database
- **Default Page Size:** 20 items
- **Max Page Size:** 100 items

### 5.4 Caching
- **Stats Cache:** Redis, TTL 5 minutes
- **File List Cache:** Redis, TTL 1 minute
- **Cache Invalidation:** On file upload/delete

### 5.5 S3 Path Structure
```
s3://{bucket}/
├── postgresql/
│   └── {database_name}/
│       └── {timestamp}_{database_name}.dump.gz
├── mysql/
│   └── {database_name}/
│       └── {timestamp}_{database_name}.dump.gz
└── mongodb/
    └── {database_name}/
        └── {timestamp}_{database_name}.dump.gz
```

---

## 6. Risk Mitigation

| Risk | Mitigation |
|------|------------|
| S3 API rate limiting | Implement caching, batch operations |
| Large file download timeout | Use presigned URL, client-side download |
| S3 credentials leaked | Use IAM roles, rotate credentials regularly |
| Stats calculation slow | Cache results, use materialized views |
| File deleted while restore in progress | Check restore status before deletion |
