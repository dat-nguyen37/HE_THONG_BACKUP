# Restore Module - Process Log

## Trạng thái hiện tại
- **Module:** Restore (Backend + Frontend)
- **Bắt đầu:** 2026-07-23
- **Trạng thái:** Done

---

## Log

[2026-07-23T23:30:00] - Review plan - done - Đọc plan/05-restore-plan.md với 5 phases
[2026-07-23T23:35:00] - Restore types - done - Tạo restore.types.ts với RestoreStatus, RestoreStage, LogLevel
[2026-07-23T23:40:00] - Restore model - done - Sequelize model với status, progress, currentStage, errorMessage
[2026-07-23T23:45:00] - RestoreLog model - done - Sequelize model cho restore logs (level, stage, message)
[2026-07-23T23:50:00] - Restore repository - done - CRUD operations, addLog, getLogs
[2026-07-23T23:55:00] - Restore command utility - done - buildRestoreCommand cho PostgreSQL, MySQL, MongoDB, MSSQL
[2026-07-23T24:00:00] - Restore service - done - create, processRestore (download → safety snapshot → restore), cancel
[2026-07-23T24:05:00] - Restore controller - done - HTTP handlers: create, getAll, getById, getProgress, getLogs, cancel
[2026-07-23T24:10:00] - Restore routes - done - /api/restores với auth middleware + validation
[2026-07-23T24:15:00] - Backend index update - done - Thêm restore routes vào Express app
[2026-07-23T24:20:00] - Frontend restore API - done - restoresApi.ts với create, getAll, getById, getProgress, getLogs, cancel
[2026-07-23T24:25:00] - RestorePage - done - List restore jobs + Create modal (select backup, target DB, confirm)
[2026-07-23T24:30:00] - RestoreDetailPage - done - Progress bar + stages + logs viewer
[2026-07-23T24:35:00] - Frontend routing - done - /restore, /restores/:id
[2026-07-23T24:40:00] - DashboardLayout update - done - Kích hoạt Restore link
[2026-07-23T24:45:00] - Build verify - done - `vite build` thành công

---

## API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/restores | Create restore job | Yes |
| GET | /api/restores | List restore jobs | Yes |
| GET | /api/restores/:id | Get restore detail | Yes |
| GET | /api/restores/:id/progress | Get restore progress | Yes |
| GET | /api/restores/:id/logs | Get restore logs | Yes |
| POST | /api/restores/:id/cancel | Cancel restore | Yes |

## Frontend Pages

| Route | Page | Description |
|-------|------|-------------|
| /restore | RestorePage | List restore jobs + Create modal |
| /restores/:id | RestoreDetailPage | Progress + stages + logs |

## Backend Files Created

- `backend/src/types/restore.types.ts` - Types & interfaces
- `backend/src/database/models/Restore.ts` - Sequelize model
- `backend/src/database/models/RestoreLog.ts` - Sequelize model for logs
- `backend/src/repositories/restore.repository.ts` - DB operations
- `backend/src/utils/restore-command.ts` - Restore command builder
- `backend/src/services/restore.service.ts` - Business logic with async pipeline
- `backend/src/validators/restore.validator.ts` - Joi validation
- `backend/src/controllers/restore.controller.ts` - HTTP handlers
- `backend/src/routes/restore.routes.ts` - Express routes

## Frontend Files Created

- `frontend/src/services/restoresApi.ts` - API service + helpers
- `frontend/src/pages/RestorePage.tsx` - List + Create modal
- `frontend/src/pages/RestoreDetailPage.tsx` - Progress + logs viewer

---

## Backend Pagination - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Sửa `GET /api/restores` trả về paginated response thay vì array

### Changes:
- Repository: `findAll()` dùng `findAndCountAll()` trả về `{ items, total }`
- Service: `getAll()` trả về `{ items, total, page, totalPages }`
- Controller: Trả về paginated response

### Response Format:
```json
{
  "success": true,
  "data": {
    "items": [...],
    "total": 25,
    "page": 1,
    "totalPages": 3
  }
}
```

### Files Modified:
- `backend/src/repositories/restore.repository.ts` - findAll → findAndCountAll
- `backend/src/services/restore.service.ts` - getAll returns paginated
- `backend/src/controllers/restore.controller.ts` - Return paginated data

---

## React Query Integration + Component Split - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Refactor RestorePage + RestoreDetailPage dùng React Query, tách components

### Changes:
- Tạo custom hooks: `useRestores`, `useRestore`, `useRestoreProgress` (auto-poll 2s), `useRestoreLogs` (auto-poll khi running), `useCompletedBackups`, `useConnections`, `useCreateRestore`, `useCancelRestore`
- Tách constants: `RESTORE_STAGES`, `RUNNING_STATUSES`
- Tách components: `CreateRestoreModal`, `RestoresTable`, `RestoreProgressView`, `RestoreResultBanner`, `RestoreLogs`, `RestoreListSkeleton`, `DetailSkeleton`
- RestorePage giảm từ ~180 dòng xuống ~80 dòng
- RestoreDetailPage giảm từ ~250 dòng xuống ~100 dòng

### Files Created:
- `frontend/src/modules/restore/constants.ts` - Constants
- `frontend/src/modules/restore/hooks/useRestores.ts` - React Query hooks
- `frontend/src/modules/restore/components/CreateRestoreModal.tsx` - Create modal
- `frontend/src/modules/restore/components/RestoresTable.tsx` - Table with pagination
- `frontend/src/modules/restore/components/RestoreProgressView.tsx` - Progress view
- `frontend/src/modules/restore/components/RestoreResultBanner.tsx` - Result banner
- `frontend/src/modules/restore/components/RestoreLogs.tsx` - Logs viewer
- `frontend/src/modules/restore/components/RestoreListSkeleton.tsx` - Loading skeleton
- `frontend/src/modules/restore/components/DetailSkeleton.tsx` - Detail loading

### Files Modified:
- `frontend/src/services/restoresApi.ts` - Added PaginatedRestores type
- `frontend/src/modules/restore/pages/RestorePage.tsx` - Refactored
- `frontend/src/modules/restore/pages/RestoreDetailPage.tsx` - Refactored

## Restore Pipeline

1. **Downloading** (0-30%) - Download backup file from MinIO to temp
2. **Creating Safety Snapshot** (30-60%) - Backup target DB before restore
3. **Restoring** (60-100%) - Execute restore command (pg_restore, mysql, mongorestore)

## Safety Features

- 2-step confirmation (must type database name)
- Safety snapshot before restore
- Detailed logging at each stage
- Cancel support for pending/downloading stages
