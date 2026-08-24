# Backup Manual Module - Process Log

## Trạng thái hiện tại
- **Module:** Backup Manual (Backend + Frontend)
- **Bắt đầu:** 2026-07-23
- **Trạng thái:** Done

---

## Log

[2026-07-23T19:00:00] - Review design exports - done - Đọc 5 UI screens: manual backup select, progress (45%), completed, failed, backup files explorer
[2026-07-23T19:05:00] - Backup types - done - Tạo backup.types.ts với BackupType, BackupStatus, DTOs, Response types
[2026-07-23T19:10:00] - Backup model - done - Sequelize model với UUID, connectionId, status, progress, fileSize, compressedSize
[2026-07-23T19:15:00] - Backup repository - done - CRUD operations, findByConnectionId, getStats, getRecentBackups
[2026-07-23T19:20:00] - Dump command utility - done - buildDumpCommand cho PostgreSQL, MySQL, MongoDB, Redis + formatFileSize, formatDuration
[2026-07-23T19:25:00] - Backup service - done - startBackup, executeBackup (async), cancelBackup, getProgress, getAll, getById, getStats
[2026-07-23T19:30:00] - Backup validator - done - Joi schemas: createBackup, getBackups
[2026-07-23T19:35:00] - Backup controller - done - HTTP handlers: create, getAll, getById, getProgress, cancel, getByConnection, getStats
[2026-07-23T19:40:00] - Backup routes - done - /api/backups với auth middleware
[2026-07-23T19:45:00] - Backend index update - done - Thêm backup routes vào Express app
[2026-07-23T19:50:00] - Frontend backup API - done - backupsApi.ts với create, getAll, getById, getProgress, cancel, getStats
[2026-07-23T19:55:00] - BackupsListPage - done - List view với table hiển thị timestamp, target, status, size
[2026-07-23T20:00:00] - ManualBackupPage - done - Select database dropdown, DB info card, start button, recent backups table
[2026-07-23T20:05:00] - BackupDetailPage - done - Running state (progress bar, stages, cancel) + Completed/Failed state (metrics, file metadata)
[2026-07-23T20:10:00] - Frontend routing - done - /backups, /backups/new, /backups/:id
[2026-07-23T20:15:00] - Dashboard update - done - Thêm link到 Backups
[2026-07-23T20:20:00] - Build verify - done - `vite build` thành công
[2026-07-23T11:03:00] - API test - done - Tạo backup MySQL thành công: 25MB dump → 17.5MB compressed

---

## API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/backups | Start manual backup | Yes |
| GET | /api/backups | List all backups | Yes |
| GET | /api/backups/:id | Get backup by ID | Yes |
| GET | /api/backups/:id/progress | Get backup progress | Yes |
| POST | /api/backups/:id/cancel | Cancel backup | Yes |
| GET | /api/backups/connection/:connectionId | Get recent backups by connection | Yes |
| GET | /api/backups/stats | Get backup stats | Yes |

## Frontend Pages

| Route | Page | Description |
|-------|------|-------------|
| /backups | BackupsListPage | List all backups with table |
| /backups/new | ManualBackupPage | Select database + start backup |
| /backups/:id | BackupDetailPage | Running progress or completed/failed details |

## Backend Files Created

- `backend/src/types/backup.types.ts` - Types & interfaces
- `backend/src/database/models/Backup.ts` - Sequelize model
- `backend/src/repositories/backup.repository.ts` - DB operations
- `backend/src/utils/dump-command.ts` - Dump command builder
- `backend/src/services/backup.service.ts` - Business logic with async execution
- `backend/src/validators/backup.validator.ts` - Joi validation
- `backend/src/controllers/backup.controller.ts` - HTTP handlers
- `backend/src/routes/backup.routes.ts` - Express routes

## Frontend Files Created

- `frontend/src/services/backupsApi.ts` - API service + helpers
- `frontend/src/pages/BackupsListPage.tsx` - List page
- `frontend/src/pages/ManualBackupPage.tsx` - Manual backup form
- `frontend/src/pages/BackupDetailPage.tsx` - Detail/progress page

## Test Results

- ✅ MySQL backup: quanlytaisan database → 25MB dump → 17.5MB compressed (4.4s)
- ✅ Backup progress tracking works
- ✅ Backup status updates (pending → dumping → compressing → uploading → completed)

---

## Checksum (SHA256) - Added 2026-08-09

- **Trạng thái:** Done
- **Mô tả:** Tính SHA256 checksum khi backup để verify tính toàn vẹn file
- **Files:**
  - `backend/src/utils/checksum.ts` - SHA256 utilities (mới)
  - `backend/src/database/models/Backup.ts` - Thêm field `checksum`
  - `backend/src/services/backup.service.ts` - Tính checksum sau khi upload
  - `backend/database/migrations/005_add_checksum_to_backups.sql` - Migration

---

## React Query Integration + Component Split - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Refactor BackupsListPage + BackupDetailPage dùng React Query, tách components

### Changes:
- Tạo custom hooks: `useBackups`, `useBackup`, `useBackupProgress` (với auto-polling), `useCreateBackup`, `useCancelBackup`, `useSchedules`, `useCreateSchedule`, `useToggleSchedule`, `useDeleteSchedule`
- Tách constants: `BACKUP_STATUS_MAP`, `BACKUP_STATUS_DETAIL`, `SCHEDULE_STATUS_COLORS`, `BACKUP_STAGES`, `RUNNING_STATUSES`
- Tách components: `BackupQuickTab`, `ScheduleTab`, `BackupsTable`, `BackupListSkeleton`, `BackupRunningView`, `BackupResultView`, `DetailSkeleton`
- BackupsListPage giảm từ ~350 dòng xuống ~110 dòng
- BackupDetailPage giảm từ ~250 dòng xuống ~100 dòng
- `useBackupProgress` tự poll mỗi 2s khi backup đang chạy, dừng khi hoàn thành

### Files Created:
- `frontend/src/modules/backups/constants.ts` - Constants & enums
- `frontend/src/modules/backups/hooks/useBackups.ts` - React Query hooks
- `frontend/src/modules/backups/components/BackupQuickTab.tsx` - Tab sao lưu ngay
- `frontend/src/modules/backups/components/ScheduleTab.tsx` - Tab lịch chạy
- `frontend/src/modules/backups/components/BackupsTable.tsx` - Bảng backups
- `frontend/src/modules/backups/components/BackupListSkeleton.tsx` - Loading skeleton
- `frontend/src/modules/backups/components/BackupRunningView.tsx` - Running state UI
- `frontend/src/modules/backups/components/BackupResultView.tsx` - Result state UI
- `frontend/src/modules/backups/components/DetailSkeleton.tsx` - Detail loading

### Files Modified:
- `frontend/src/modules/backups/pages/BackupsListPage.tsx` - Refactored
- `frontend/src/modules/backups/pages/BackupDetailPage.tsx` - Refactored

---

## Gộp Backups + FileSync - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Gộp BackupsListPage + FileSyncPage thành BackupsSyncPage với 3 tabs

### Changes:
- Tạo `BackupsSyncPage.tsx` gộp 2 trang vào 1
- Tab "Sao lưu" - hiển thị backup quick actions + backups table
- Tab "Đồng bộ file" - hiển thị sources/destinations/jobs (sub-tabs)
- Tab "Lịch chạy" - hiển thị backup schedules
- Redirect `/filesync` → `/backups`
- Sidebar: Bỏ link "/filesync", đổi tên "/backups" thành "Sao lưu & Đồng bộ"

### Files Created:
- `frontend/src/modules/backups/pages/BackupsSyncPage.tsx` - Merged page

### Files Modified:
- `frontend/src/App.tsx` - Updated routes
- `frontend/src/shared/components/DashboardLayout.tsx` - Updated sidebar
