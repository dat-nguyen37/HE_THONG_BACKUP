# S3/MinIO File Management Module - Process Log

## Trạng thái hiện tại
- **Module:** File Management (MinIO-based)
- **Bắt đầu:** 2026-07-23
- **Trạng thái:** Done

---

## Log

[2026-07-23T22:00:00] - Review plan + design - done - Đọc plan/04-s3-file-management-plan.md và UI screens (files explorer, file details)
[2026-07-23T22:05:00] - Update plan to MinIO - done - Đổi S3 → MinIO (S3-compatible), cập nhật tech decisions
[2026-07-23T22:10:00] - File types - done - Tạo file.types.ts với BackupFile, FileDetail, StorageStats, PaginatedFiles
[2026-07-23T22:15:00] - MinIO config - done - Tạo config/minio.ts với S3Client, listFiles, getMetadata, presignedUrl, delete
[2026-07-23T22:20:00] - File service - done - Business logic: getAll (paginated), getById, getDownloadUrl, delete, getStats
[2026-07-23T22:25:00] - File controller - done - HTTP handlers: getAll, getById, download, delete, getStats
[2026-07-23T22:30:00] - File routes - done - /api/files với auth middleware
[2026-07-23T22:35:00] - Backend index update - done - Thêm file routes vào Express app
[2026-07-23T22:40:00] - Frontend files API - done - filesApi.ts với getAll, getById, getDownloadUrl, delete, getStats
[2026-07-23T22:45:00] - FilesPage - done - Storage stats + search + filter + file table + pagination
[2026-07-23T22:50:00] - FileDetailPage - done - File info + MinIO location + lifecycle events
[2026-07-23T22:55:00] - Frontend routing - done - /files, /files/:id
[2026-07-23T23:00:00] - DashboardLayout update - done - Kích hoạt Files link
[2026-07-23T23:05:00] - Build verify - done - `vite build` thành công
[2026-07-25T17:10:00] - Add retentionDays to Connection - done - Thêm field retentionDays (default 30 ngày)
[2026-07-25T17:15:00] - File tree API - done - GET /api/files/tree: group by connection → files
[2026-07-25T17:20:00] - Delete from MinIO - done - DELETE /api/files/:id xóa file trên MinIO
[2026-07-25T17:25:00] - Delete by connection - done - DELETE /api/files/connection/:id xóa tất cả files của connection
[2026-07-25T17:30:00] - Retention policy API - done - POST /api/files/retention: tự động xóa files cũ
[2026-07-25T17:35:00] - FilesPage redesign - done - Tree view: connection → files, nút xóa, retention info
[2026-07-25T17:40:00] - Build verify - done - `vite build` thành công
[2026-07-25T17:50:00] - RetentionConfig model - done - Sequelize model với connectionId, retentionDays, fileTypes, isActive
[2026-07-25T17:55:00] - Retention types + service - done - CRUD + executeRetention (auto-delete old files)
[2026-07-25T18:00:00] - Retention controller + routes - done - /api/retention với CRUD + toggle + execute
[2026-07-25T18:05:00] - Frontend retention API - done - retentionApi.ts
[2026-07-25T18:10:00] - FilesPage tabs - done - Tabs: Files + Retention, modal CRUD retention rules
[2026-07-25T18:15:00] - Build verify - done - `vite build` thành công

---

## Changes from S3 to MinIO

- MinIO là S3-compatible → dùng chung AWS SDK v3
- Thêm `endpoint: MINIO_ENDPOINT` và `forcePathStyle: true` trong S3Client config
- Config qua env vars: MINIO_ENDPOINT, MINIO_ACCESS_KEY, MINIO_SECRET_KEY, MINIO_BUCKET
- Presigned URL hoạt động tương tự S3

## API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | /api/files | List files (paginated, search, sort) | Yes |
| GET | /api/files/:id | Get file detail | Yes |
| GET | /api/files/:id/download | Get download URL | Yes |
| DELETE | /api/files/:id | Delete file | Yes |
| GET | /api/files/stats | Get storage statistics | Yes |

## Frontend Pages

| Route | Page | Description |
|-------|------|-------------|
| /files | FilesPage | Storage stats + file list + search + pagination |
| /files/:id | FileDetailPage | File info + MinIO location + lifecycle events |

## Backend Files Created

- `backend/src/config/minio.ts` - MinIO/S3 client config
- `backend/src/types/file.types.ts` - Types & interfaces
- `backend/src/services/file.service.ts` - Business logic
- `backend/src/controllers/file.controller.ts` - HTTP handlers
- `backend/src/routes/file.routes.ts` - Express routes

## Frontend Files Created

- `frontend/src/services/filesApi.ts` - API service + helpers
- `frontend/src/pages/FilesPage.tsx` - File list with stats
- `frontend/src/pages/FileDetailPage.tsx` - File detail

## MinIO Environment Variables

```env
MINIO_ENDPOINT=http://localhost:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_BUCKET=webbackupmanager
MINIO_REGION=us-east-1
```

---

## Pagination Feature - Added 2026-08-09

- **Trạng thái:** Done 2026-10-21 (thư mục + file đã có từ trước; danh sách quy tắc lưu giữ bổ sung 2026-10-21 — xem mục cuối)
- **Mô tả:** Thêm phân trang cho directories và files trong Files tab, và retention rules trong Retention tab

### Changes:
1. **Files Tab - Directories**: Chỉ list các connections (directories), mỗi trang 10 items
2. **Files Tab - Files**: Khi mở 1 connection, list files của connection đó với pagination
3. **Retention Tab**: Phân trang retention rules

### API Changes:
- `GET /api/files/tree` → `GET /api/files/directories?page=1&limit=10` (paginated directories)
- `GET /api/files/connection/:id?page=1&limit=10` (paginated files in connection)
- `GET /api/retention?page=1&limit=10` (paginated retention rules)

### Files:
- `backend/src/services/file.service.ts` - Thêm getDirectories(), getFilesByConnection()
- `backend/src/controllers/file.controller.ts` - Thêm getDirectories(), getFilesByConnection()
- `backend/src/routes/file.routes.ts` - Thêm routes mới
- `frontend/src/services/filesApi.ts` - Thêm API calls mới
- `frontend/src/pages/FilesPage.tsx` - Cập nhật UI với pagination

---

## React Query Integration + Component Split - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Refactor FilesPage + FileDetailPage dùng React Query, tách components

### Changes:
- Tạo custom hooks: `useStorageStats`, `useDirectories`, `useConnectionFiles`, `useFileDetail`, `useConnections`, `useRetentions`, `useDeleteFile`, `useDeleteFilesByConnection`, `useDownloadFile`, `useCreateRetention`, `useUpdateRetention`, `useToggleRetention`, `useDeleteRetention`
- Tách constants: `DB_TYPE_COLORS`, `DB_TYPE_ICONS`
- Tách components: `StorageStatsCard`, `ConnectionFileList`, `RetentionTab`, `RetentionFormModal`, `FilesPageSkeleton`, `FileInfoCard`, `S3LocationCard`, `LifecycleEvents`, `DetailSkeleton`
- FilesPage giảm từ ~400 dòng xuống ~140 dòng
- FileDetailPage giảm từ ~180 dòng xuống ~120 dòng

### Files Created:
- `frontend/src/modules/files/constants.ts` - Constants
- `frontend/src/modules/files/hooks/useFiles.ts` - React Query hooks
- `frontend/src/modules/files/components/StorageStatsCard.tsx` - Stats overview
- `frontend/src/modules/files/components/ConnectionFileList.tsx` - File tree
- `frontend/src/modules/files/components/RetentionTab.tsx` - Retention rules tab
- `frontend/src/modules/files/components/RetentionFormModal.tsx` - Add/edit modal
- `frontend/src/modules/files/components/FilesPageSkeleton.tsx` - Loading skeleton
- `frontend/src/modules/files/components/FileInfoCard.tsx` - File info card
- `frontend/src/modules/files/components/S3LocationCard.tsx` - MinIO location
- `frontend/src/modules/files/components/LifecycleEvents.tsx` - Timeline
- `frontend/src/modules/files/components/DetailSkeleton.tsx` - Detail loading

### Files Modified:
- `frontend/src/modules/files/pages/FilesPage.tsx` - Refactored
- `frontend/src/modules/files/pages/FileDetailPage.tsx` - Refactored

---

## File Repository Extraction - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Tách DB queries từ file.service.ts và retention.service.ts ra repositories

### Changes:
- Tạo `file.repository.ts` - Backup (files) và Connection queries
- Tạo `retention.repository.ts` - RetentionConfig queries
- Refactor `file.service.ts` - Dùng fileRepository thay vì import models trực tiếp
- Refactor `retention.service.ts` - Dùng retentionRepository thay vì import models trực tiếp

### Files Created:
- `backend/src/modules/file/repositories/file.repository.ts`
- `backend/src/modules/file/repositories/retention.repository.ts`

### Files Modified:
- `backend/src/modules/file/services/file.service.ts` - Dùng repository
- `backend/src/modules/file/services/retention.service.ts` - Dùng repository

## Thống kê dung lượng khi MinIO treo - Added 2026-10-19

**Trạng thái:** done

**Changes**
- [2026-10-19T00:00:00+07:00] - getStats timeout - done - `fileService.getStats` liệt kê bucket với `abortSignal` 10s; lỗi/quá hạn → `minioAvailable: false` (trước đây request treo vô hạn khi Docker/MinIO không phản hồi, hoặc im lặng trả 0 B khi lỗi)
- [2026-10-19T00:00:00+07:00] - StorageStatsCard - done - skeleton đúng bố cục, `ErrorState` + thử lại, cảnh báo "MinIO không phản hồi"

**Files Created/Modified**
- backend: `modules/file/services/file.service.ts`, `modules/file/types/file.types.ts`
- frontend: `services/filesApi.ts`, `modules/files/components/StorageStatsCard.tsx`, `modules/files/pages/FilesPage.tsx`

## Phân trang quy tắc lưu giữ - Added 2026-10-21

**Trạng thái:** done

**Changes**
- [2026-10-21T00:00:00+07:00] - Rà lại - done - Thư mục (`GET /files/directories`) và file theo CSDL (`GET /files/connection/:id`) đã phân trang + `<Pagination>` trên UI; `GET /retention` vẫn trả mảng thuần
- [2026-10-21T00:00:00+07:00] - Backend - done - `GET /retention?page&limit` (mặc định 10, tối đa 100) trả `{ items, total, page, totalPages }` qua `retentionRepository.findPageByUser` (`findAndCountAll`); `findAllByUser` giữ cho chỗ cần đủ danh sách (thư mục, chạy retention)
- [2026-10-21T00:00:00+07:00] - Frontend - done - `retentionApi.getAll(page, limit)`, `useRetentions(page)` (giữ dữ liệu trang trước khi chuyển trang), `RetentionTab` thêm `<Pagination>`; xoá dòng cuối của trang cuối tự lùi trang
- [2026-10-21T00:00:00+07:00] - Kiểm tra - done - API: page 1/2, page/limit sai → mặc định; build 2 phía

**Files Created/Modified**
- backend: `modules/file/{controllers/retention.controller,services/retention.service,repositories/retention.repository}.ts`
- frontend: `services/retentionApi.ts`, `modules/files/hooks/useFiles.ts`, `modules/files/components/RetentionTab.tsx`

## Timeout MinIO + vá mass-assignment quy tắc lưu giữ - Added 2026-10-21

**Trạng thái:** done

**Changes**
- [2026-10-21T00:00:00+07:00] - Timeout MinIO - done - `s3Client` thêm `requestHandler: { connectionTimeout: 5_000, socketTimeout: 120_000 }`. socketTimeout tính theo thời gian không có dữ liệu nên file lớn không bị cắt. Đo với MinIO thật: upload 200 MB (multipart) 18s, tải về 8s, checksum khớp; endpoint không tới được → TimeoutError sau 16s (SDK thử 3 lần); server nhận kết nối nhưng không trả lời → TimeoutError sau 361s (3 × 120s)
- [2026-10-21T00:00:00+07:00] - Retention - done - route bỏ `{ assign: false }`: `PUT /retention/:id` trước đây đưa nguyên body vào `retentionRepository.update` → ghi được `createdBy`, `connectionId`, `lastDeletedCount`… Nay chỉ nhận trường trong schema. Kiểm tra: tạo/sửa kèm trường lạ → bị bỏ, quy tắc vẫn thuộc user

**Files Created/Modified**
- backend: `config/minio.ts`, `modules/file/routes/retention.routes.ts`, `middlewares/validate.middleware.ts`
