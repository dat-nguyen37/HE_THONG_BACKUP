# Backup Scheduled Module - Process Log

## Trạng thái hiện tại
- **Module:** Backup Scheduled (Backend + Frontend)
- **Bắt đầu:** 2026-07-23
- **Trạng thái:** Done

---

## Log

[2026-07-23T20:30:00] - Review plan - done - Đọc plan/03-backup-scheduled-plan.md với 6 phases
[2026-07-23T20:35:00] - Schedule types - done - Tạo schedule.types.ts với CreateScheduleDTO, UpdateScheduleDTO, CronParseResult
[2026-07-23T20:40:00] - BackupSchedule model - done - Sequelize model với cronExpression, timezone, maxBackups, isActive, nextRunAt
[2026-07-23T20:45:00] - Schedule repository - done - CRUD operations, findActiveSchedules, getHistory
[2026-07-23T20:50:00] - Cron service - done - parseCronExpression, getNextRunTime, matchesSchedule, describeCronExpression
[2026-07-23T20:55:00] - Schedule service - done - Business logic: getAll, getById, create, update, toggle, delete, getHistory
[2026-07-23T21:00:00] - Schedule validator - done - Joi schemas: createSchedule, updateSchedule, validateCron
[2026-07-23T21:05:00] - Schedule controller - done - HTTP handlers: getAll, getById, create, update, toggle, delete, getHistory, validateCron
[2026-07-23T21:10:00] - Schedule routes - done - /api/schedules với auth middleware
[2026-07-23T21:15:00] - Backend index update - done - Thêm schedule routes vào Express app
[2026-07-23T21:20:00] - Frontend schedule API - done - schedulesApi.ts với create, getAll, getById, toggle, delete, validateCron
[2026-07-23T21:25:00] - SchedulesPage - done - List view với create modal, toggle switch, delete
[2026-07-23T21:30:00] - Frontend routing - done - /schedules
[2026-07-23T21:35:00] - Dashboard update - done - Thêm link到 Schedules
[2026-07-23T21:40:00] - Build verify - done - `vite build` thành công
[2026-07-23T14:05:00] - API test - done - Tạo schedule thành công, toggle hoạt động

## Fixes Applied

- Fixed `SequelizeEagerLoadingError`: Added `belongsTo` association between BackupSchedule and Connection
- Fixed `connectionName: "Unknown"`: Fetch schedule with connection info after create
- Removed foreign key references from Backup/BackupSchedule models (caused constraint errors)
- **[2026-08-04] Fixed: Scheduled backups not executing** - Thêm scheduler.service.ts chạy mỗi phút để kiểm tra và thực thi backup theo lịch

---

## API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | /api/schedules | List all schedules | Yes |
| POST | /api/schedules | Create schedule | Yes |
| GET | /api/schedules/:id | Get schedule by ID | Yes |
| PUT | /api/schedules/:id | Update schedule | Yes |
| DELETE | /api/schedules/:id | Delete schedule | Yes |
| PATCH | /api/schedules/:id/toggle | Toggle schedule active/inactive | Yes |
| GET | /api/schedules/:id/history | Get backup history for schedule | Yes |
| POST | /api/schedules/validate-cron | Validate cron expression | Yes |

## Frontend Pages

| Route | Page | Description |
|-------|------|-------------|
| /schedules | SchedulesPage | List schedules, create modal, toggle, delete |

## Backend Files Created

- `backend/src/types/schedule.types.ts` - Types & interfaces
- `backend/src/database/models/BackupSchedule.ts` - Sequelize model
- `backend/src/repositories/schedule.repository.ts` - DB operations
- `backend/src/services/cron.service.ts` - Cron expression parser
- `backend/src/services/schedule.service.ts` - Business logic
- `backend/src/services/scheduler.service.ts` - Background scheduler (thực thi backup theo lịch)
- `backend/src/validators/schedule.validator.ts` - Joi validation
- `backend/src/controllers/schedule.controller.ts` - HTTP handlers
- `backend/src/routes/schedule.routes.ts` - Express routes

## Frontend Files Created

- `frontend/src/services/schedulesApi.ts` - API service + CRON_PRESETS
- `frontend/src/pages/SchedulesPage.tsx` - Schedule management page

## Cron Presets Available

- Every hour: `0 * * * *`
- Every day at 2:00 AM: `0 2 * * *`
- Every Sunday at 2:00 AM: `0 2 * * 0`
- 1st of every month at 2:00 AM: `0 2 1 * *`
- Every weekday at 2:00 AM: `0 2 * * 1-5`
- Every 6 hours: `0 */6 * * *`
- Every 12 hours: `0 */12 * * *`

## Scheduler Architecture (Added 2026-08-04)

### Vấn đề ban đầu
- Schedule có `nextRunAt` nhưng không có scheduler chạy trong backend
- Frontend hiển thị "Overdue" khi `nextRunAt < now` nhưng backup không được tạo

### Giải pháp
- Tạo `scheduler.service.ts` với background scheduler chạy mỗi 60 giây
- Scheduler kiểm tra các schedule có `isActive=true` và `nextRunAt <= now`
- Với mỗi schedule đến hạn:
  1. Tạo backup record với `type: "scheduled"`
  2. Execute backup (dump → upload MinIO → cleanup)
  3. Cập nhật `nextRunAt`, `lastRunAt`, `lastRunStatus`
  4. Nếu fail, tăng `consecutiveFailures` và lưu `lastErrorMessage`

### Flow
```
Server Start → schedulerService.start()
    ↓
Every 60s → checkAndExecuteDueSchedules()
    ↓
For each due schedule → executeScheduledBackup()
    ↓
Backup complete → update schedule (nextRunAt, lastRunAt, status)
```

### Files
- `backend/src/services/scheduler.service.ts` - Background scheduler
- `backend/src/index.ts` - Start scheduler on server boot

---

## Checksum (SHA256) - Added 2026-08-09

- **Trạng thái:** Done
- **Mô tả:** Tính SHA256 checksum khi scheduled backup để verify tính toàn vẹn file
- **Files:**
  - `backend/src/services/scheduler.service.ts` - Thêm checksum calculation


## Tự thử lại khi chạy theo lịch thất bại - Added 2026-10-21

**Trạng thái:** done

**Changes**
- [2026-10-21T00:00:00+07:00] - Model - done - `backup_schedules.retry_attempt` (INTEGER, mặc định 0) — số lần đã thử lại cho lần chạy đang lỗi, lưu DB nên khởi động lại server không mất
- [2026-10-21T00:00:00+07:00] - Kế hoạch thử lại - done - `services/schedule-retry.ts` `planRetry()`: 5 → 15 → 30 phút (tối đa 3 lần); lần chạy chính kế tiếp sớm hơn → bỏ thử lại riêng; hết lượt → về lịch cron, đặt lại 0
- [2026-10-21T00:00:00+07:00] - Scheduler - done - `updateScheduleFailure(..., retryable)`: còn lượt → chỉ ghi log, chưa gửi email/cảnh báo; hết lượt → email + cảnh báo "… (đã thử lại N lần)". Lỗi cấu hình (lịch mất kết nối CSDL / tác vụ đồng bộ) → `retryable=false`. Thành công → `retryAttempt = 0`
- [2026-10-21T00:00:00+07:00] - Frontend - done - tab Lịch chạy hiện "Thử lại lần x/3" dưới "Lần chạy tới"
- [2026-10-21T00:00:00+07:00] - Kiểm tra - done - 7 test `planRetry`; test DB với lịch tạm: 5/15/30 phút, lần 4 về lịch 02:00, đúng 1 cảnh báo khi hết lượt, lỗi cấu hình không thử lại (lịch tạm đã xoá)

**Files Created/Modified**
- backend: `database/models/BackupSchedule.ts`, `modules/backup/services/{schedule-retry.ts,scheduler.service.ts}`, `modules/backup/repositories/schedule.repository.ts`
- frontend: `services/schedulesApi.ts`, `modules/backups/components/ScheduleTab.tsx`
