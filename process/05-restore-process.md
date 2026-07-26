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

## Restore Pipeline

1. **Downloading** (0-30%) - Download backup file from MinIO to temp
2. **Creating Safety Snapshot** (30-60%) - Backup target DB before restore
3. **Restoring** (60-100%) - Execute restore command (pg_restore, mysql, mongorestore)

## Safety Features

- 2-step confirmation (must type database name)
- Safety snapshot before restore
- Detailed logging at each stage
- Cancel support for pending/downloading stages
