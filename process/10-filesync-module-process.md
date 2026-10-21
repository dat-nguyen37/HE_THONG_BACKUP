# 10 - FileSync Module - Process

> Theo dõi tiến trình triển khai FileSync Module (Đồng bộ file tự động)

---

## Trạng thái: ✅ Completed

---

## Architecture: Module-based 4-Tier Pattern

```
backend/src/modules/filesync/
├── repositories/    ← Database operations
├── services/        ← Business logic
├── controllers/     ← HTTP handlers
├── routes/          ← API routes
└── connectors/      ← SFTP/FTP/S3
```

---

## Phase 1: Backend Foundation ✅

### 1.1 Database Models ✅

| # | Model | Table | Status |
|---|-------|-------|--------|
| 1 | FileSyncSource | filesync_sources | ✅ |
| 2 | FileSyncDestination | filesync_destinations | ✅ |
| 3 | FileSyncRule | filesync_rules | ✅ |
| 4 | FileSyncSchedule | filesync_schedules | ✅ |
| 5 | FileSyncJob | filesync_jobs | ✅ |
| 6 | FileSyncJobFile | filesync_job_files | ✅ |
| 7 | Register models in index.ts | - | ✅ |

### 1.2 Types & Validators ✅

| # | File | Status |
|---|------|--------|
| 1 | modules/filesync/types/index.ts | ✅ |
| 2 | modules/filesync/validators/filesync.validator.ts | ✅ |

### 1.3 Repositories ✅

| # | Repository | File | Status |
|---|------------|------|--------|
| 1 | FileSyncSourceRepository | modules/filesync/repositories/filesync-source.repository.ts | ✅ |
| 2 | FileSyncDestinationRepository | modules/filesync/repositories/filesync-destination.repository.ts | ✅ |
| 3 | FileSyncRuleRepository | modules/filesync/repositories/filesync-rule.repository.ts | ✅ |
| 4 | FileSyncScheduleRepository | modules/filesync/repositories/filesync-schedule.repository.ts | ✅ |
| 5 | FileSyncJobRepository | modules/filesync/repositories/filesync-job.repository.ts | ✅ |
| 6 | FileSyncJobFileRepository | modules/filesync/repositories/filesync-job-file.repository.ts | ✅ |

### 1.4 Services ✅

| # | Service | File | Status |
|---|---------|------|--------|
| 1 | FileSyncSourceService | modules/filesync/services/filesync-source.service.ts | ✅ |
| 2 | FileSyncDestinationService | modules/filesync/services/filesync-destination.service.ts | ✅ |
| 3 | FileSyncScheduleService | modules/filesync/services/filesync-schedule.service.ts | ✅ |
| 4 | FileSyncJobService | modules/filesync/services/filesync-job.service.ts | ✅ |

### 1.5 Controllers ✅

| # | Controller | File | Status |
|---|------------|------|--------|
| 1 | FileSyncSourceController | modules/filesync/controllers/filesync-source.controller.ts | ✅ |
| 2 | FileSyncDestinationController | modules/filesync/controllers/filesync-destination.controller.ts | ✅ |
| 3 | FileSyncScheduleController | modules/filesync/controllers/filesync-schedule.controller.ts | ✅ |
| 4 | FileSyncJobController | modules/filesync/controllers/filesync-job.controller.ts | ✅ |

### 1.6 Routes ✅

| # | Router | File | Status |
|---|--------|------|--------|
| 1 | FileSyncSourceRoutes | modules/filesync/routes/filesync-source.routes.ts | ✅ |
| 2 | FileSyncDestinationRoutes | modules/filesync/routes/filesync-destination.routes.ts | ✅ |
| 3 | FileSyncRuleRoutes | modules/filesync/routes/filesync-rule.routes.ts | ✅ |
| 4 | FileSyncScheduleRoutes | modules/filesync/routes/filesync-schedule.routes.ts | ✅ |
| 5 | FileSyncJobRoutes | modules/filesync/routes/filesync-job.routes.ts | ✅ |

### 1.7 Integration ✅

| # | Task | Status |
|---|------|--------|
| 1 | Create modules/filesync/index.ts (barrel export) | ✅ |
| 2 | Register routes in backend/src/index.ts | ✅ |
| 3 | TypeScript check | ✅ 0 errors |

---

## Phase 2: Source Connectors ✅

| # | Connector | Library | Status |
|---|-----------|---------|--------|
| 1 | SFTP Connector | ssh2 | ✅ |
| 2 | FTP Connector | basic-ftp | ✅ |
| 3 | S3 Connector | @aws-sdk/client-s3 | ✅ |
| 4 | Connector Factory + Index | - | ✅ |
| 5 | Update services to use connectors | - | ✅ |
| 6 | TypeScript check | - | ✅ 0 errors |

---

## Phase 3: Sync Engine ✅

| # | Task | Status |
|---|------|--------|
| 1 | Create filesync-engine.service.ts | ✅ |
| 2 | File listing + filtering | ✅ |
| 3 | Transfer with conflict strategy | ✅ |
| 4 | Retry mechanism | ✅ |
| 5 | Update controllers (sync endpoints) | ✅ |
| 6 | TypeScript check | ✅ 0 errors |

---

## Phase 4: Scheduler ✅

| # | Task | Status |
|---|------|--------|
| 1 | Create filesync-cron.service.ts | ✅ |
| 2 | Cron-based scheduling (every 60s) | ✅ |
| 3 | Manual trigger (run now) | ✅ |
| 4 | Register in main index.ts | ✅ |
| 5 | TypeScript check | ✅ 0 errors |

---

## Phase 5: Frontend - Sources ✅

| # | Task | Status |
|---|------|--------|
| 1 | Create filesyncApi.ts | ✅ |
| 2 | Create SourcesPage.tsx | ✅ |
| 3 | Update App.tsx routes | ✅ |

---

## Phase 6: Frontend - Destinations ✅

| # | Task | Status |
|---|------|--------|
| 1 | Create DestinationsPage.tsx | ✅ |
| 2 | Rules management (inline) | ✅ |
| 3 | Sync Now feature | ✅ |

---

## Phase 7: Frontend - Schedules & Jobs ✅

| # | Task | Status |
|---|------|--------|
| 1 | Create SchedulesPage.tsx | ✅ |
| 2 | Create JobsPage.tsx | ✅ |
| 3 | Job detail modal | ✅ |
| 4 | TypeScript check | ✅ 0 errors |

---

## File Structure (Module-based)

```
backend/src/
├── modules/
│   └── filesync/
│       ├── index.ts                    ← Barrel export
│       ├── types/
│       │   └── index.ts
│       ├── validators/
│       │   └── filesync.validator.ts
│       ├── repositories/
│       │   ├── filesync-source.repository.ts
│       │   ├── filesync-destination.repository.ts
│       │   ├── filesync-rule.repository.ts
│       │   ├── filesync-schedule.repository.ts
│       │   ├── filesync-job.repository.ts
│       │   └── filesync-job-file.repository.ts
│       ├── services/
│       │   ├── filesync-source.service.ts
│       │   ├── filesync-destination.service.ts
│       │   ├── filesync-rule.service.ts
│       │   ├── filesync-schedule.service.ts
│       │   ├── filesync-job.service.ts
│       │   └── filesync-engine.service.ts
│       ├── controllers/
│       │   ├── filesync-source.controller.ts
│       │   ├── filesync-destination.controller.ts
│       │   ├── filesync-rule.controller.ts
│       │   ├── filesync-schedule.controller.ts
│       │   └── filesync-job.controller.ts
│       ├── routes/
│       │   ├── filesync-source.routes.ts
│       │   ├── filesync-destination.routes.ts
│       │   ├── filesync-rule.routes.ts
│       │   ├── filesync-schedule.routes.ts
│       │   └── filesync-job.routes.ts
│       └── connectors/
│           ├── sftp.connector.ts
│           ├── ftp.connector.ts
│           ├── s3.connector.ts
│           └── index.ts
├── database/
│   ├── config.ts
│   └── models/
│       ├── FileSyncSource.ts
│       ├── FileSyncDestination.ts
│       ├── FileSyncRule.ts
│       ├── FileSyncSchedule.ts
│       ├── FileSyncJob.ts
│       └── FileSyncJobFile.ts
└── index.ts

frontend/src/modules/filesync/
├── pages/
│   ├── SourcesPage.tsx
│   ├── DestinationsPage.tsx
│   ├── SchedulesPage.tsx
│   └── JobsPage.tsx
├── components/
│   ├── SourceCard.tsx
│   ├── SourceFormModal.tsx
│   ├── DestinationCard.tsx
│   ├── DestinationFormModal.tsx
│   ├── RuleList.tsx
│   ├── RuleFormModal.tsx
│   ├── ScheduleFormModal.tsx
│   ├── JobList.tsx
│   └── JobDetailModal.tsx
├── types/
│   └── index.ts
├── hooks/
│   ├── useSources.ts
│   ├── useDestinations.ts
│   ├── useSchedules.ts
│   └── useJobs.ts
└── services/
    └── filesyncApi.ts
```

---

## React Query Integration + Component Split - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Refactor SourcesTab + DestinationsTab dùng React Query, tạo shared hooks

### Changes:
- Tạo shared hooks: `useSources`, `useDestinations`, `useRules`, `useSchedules`, `useJobs` + mutations
- Refactor SourcesTab: useState/useEffect → React Query
- Refactor DestinationsTab: useState/useEffect → React Query, split SyncResultModal
- Tạo SyncResultModal.tsx riêng

### Files Created:
- `frontend/src/modules/filesync/hooks/useFileSync.ts` - Shared React Query hooks
- `frontend/src/modules/filesync/components/SyncResultModal.tsx` - Sync result modal

### Files Modified:
- `frontend/src/modules/filesync/components/SourcesTab.tsx` - Refactored
- `frontend/src/modules/filesync/components/DestinationsTab.tsx` - Refactored

---

## Source Base Path Input - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Thêm input field `base_path` vào form tạo/sửa nguồn để chọn đường dẫn gốc đọc file

### Changes:
- Thêm input "Đường dẫn gốc (Base Path)" vào SourcesTab form
- Hiển thị `base_path` trên source card
- Field đã có sẵn trong model `FileSyncSource.basePath`, chỉ cần thêm UI

### Files Modified:
- `frontend/src/modules/filesync/components/SourcesTab.tsx` - Thêm input + display

---

## Destination - Link to Source - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Destination chọn Source có sẵn thay vì nhập connection details riêng

### Changes:
- Thêm `sourceId` field vào model `FileSyncDestination`
- Destination tự động copy connection details từ Source khi tạo
- Form tạo/sửa destination chỉ cần chọn Source + nhập base_path
- Card hiển thị source_name thay vì host/username

### New Flow:
```
Nguồn (Source)              Máy đích (Destination)
├── host/port               ├── sourceId → link tới Source
├── username/password       ├── base_path (đường dẫn GHI)
├── base_path (đọc từ)     └── conflict_strategy
└── (server A)
```

### Files Modified:
- `backend/src/database/models/FileSyncDestination.ts` - Thêm sourceId field
- `backend/src/modules/filesync/types/index.ts` - Update DTO types
- `backend/src/modules/filesync/services/filesync-destination.service.ts` - Copy connection from source
- `backend/src/modules/filesync/repositories/filesync-destination.repository.ts` - Simplify create
- `frontend/src/services/filesyncApi.ts` - Thêm source_id, source_name
- `frontend/src/modules/filesync/components/DestinationsTab.tsx` - Form chọn source

---

## FileSync Architecture Refactor - Added 2026-08-24

- **Trạng thái:** In Progress
- **Mô tả:** Đơn giản hóa FileSync - gộp Source/Destination, tạo Job table mới

### Changes:
1. Xóa `basePath` khỏi Source model (path chỉ nhập khi tạo Job)
2. Source dùng chung cho cả máy nguồn và máy đích
3. Tạo `filesync_jobs` table mới (thay vì destinations + rules)
4. Jobs cũ (execution history) → đổi tên thành `filesync_runs`

### New Architecture:
```
Source (máy chủ)      Job (công việc đồng bộ)
├── type              ├── source_id → Source nào
├── host/port         ├── source_path → Path trên source
├── endpoint (MinIO)  ├── dest_id → Source nào (gì cũng được)
├── bucket            ├── dest_path → Path trên dest
└── credentials       └── file_types → ["*.sql"]
```

### Files Modified:
- `backend/src/database/models/FileSyncSource.ts` - Xóa basePath
- `backend/src/modules/filesync/types/index.ts` - Xóa basePath
- `backend/src/modules/filesync/services/filesync-source.service.ts` - Xóa basePath
- `frontend/src/services/filesyncApi.ts` - Xóa base_path
- `frontend/src/modules/filesync/components/SourcesTab.tsx` - Xóa basePath input

### TODO (còn lại):
- [ ] Rename `FileSyncJob` → `FileSyncRun` (execution history)
- [ ] Tạo `FileSyncJob` model mới (sync config)
- [ ] Tạo Job service/repository
- [ ] Tạo Job controller/routes
- [ ] Update frontend Job UI
- [ ] Xóa `filesync_destinations` và `filesync_rules` tables

### Frontend Updates:
- Thêm `JobConfig`, `CreateJobConfigDTO`, `UpdateJobConfigDTO` types
- Thêm JobConfig API calls: getJobConfigs, createJobConfig, updateJobConfig, deleteJobConfig, toggleJobConfig
- Thêm JobConfig hooks: useJobConfigs, useCreateJobConfig, useUpdateJobConfig, useDeleteJobConfig, useToggleJobConfig
- Tạo `JobsConfigTab.tsx` - UI quản lý công việc đồng bộ
- Cập nhật `FileSyncPage.tsx` - Tabs: Nguồn / Công việc / Lịch sử
- Cập nhật `BackupsSyncPage.tsx` - Tab "Đồng bộ" dùng JobsConfigTab

### New FileSync Page Tabs:
```
Nguồn (Sources)     - Quản lý máy chủ
Công việc (Jobs)    - Quản lý công việc đồng bộ (source + dest + path + types)
Lịch sử (Runs)      - Lịch sử chạy (execution history)
```


## Kho lưu trữ Google Drive - Added 2026-10-19

**Trạng thái:** done (chưa kiểm tra với Google thật)

**Changes**
- [2026-10-19T00:00:00+07:00] - Model - done - `filesync_sources.type` thêm `gdrive`; cột `gdrive_auth_type`, `gdrive_credentials_encrypted/_iv/_tag`, `gdrive_account_email`, `gdrive_drive_id`, `gdrive_root_folder_id` (sync alter tự thêm, không xoá cột cũ)
- [2026-10-19T00:00:00+07:00] - Connector - done - `gdrive.connector.ts`: token service account (JWT RS256) / OAuth refresh; tra đường dẫn → ID có cache; list phân trang (bỏ Google Docs); đọc có Range; upload resumable khối 8 MiB, đứt mạng → hỏi trạng thái và gửi tiếp; ghi trùng tên = cập nhật nội dung; xoá = thùng rác; 429/5xx thử lại; lỗi 4xx `retryable=false`
- [2026-10-19T00:00:00+07:00] - Engine - done - `isObjectStore()` (s3, gdrive): không `.part`, không tự tạo thư mục; `isRetryableCopyError` tôn trọng `err.retryable === false`
- [2026-10-19T00:00:00+07:00] - OAuth - done - `filesync-google-auth.service.ts` + `/api/filesync/google/{config,auth-url,status/:nonce,callback}`; state JWT `purpose: "google_oauth"` 10 phút; refresh token mã hoá, giữ tạm trong RAM 15 phút theo `connectToken` dùng một lần, chỉ đúng user
- [2026-10-19T00:00:00+07:00] - Validator - done - thêm trường Google Drive; sửa thông báo lỗi custom (trước đây rỗng "failed custom validation because "), route trả thông báo lỗi đầu tiên
- [2026-10-19T00:00:00+07:00] - Frontend - done - giao thức "Google Drive" trong form kho (`GDriveFields.tsx`): service account (dán/chọn file JSON, hiện email cần thêm vào Shared Drive) hoặc "Kết nối Google" (popup + hỏi trạng thái); Shared Drive ID / thư mục gốc nhận cả link; hướng dẫn các bước
- [2026-10-19T00:00:00+07:00] - Kiểm tra - done - 30 test connector + engine với server Drive giả (resumable đứt giữa khối, ghi đè, Range, phân trang, escape tên, 429/401, lỗi cấu hình, OAuth refresh); 21 test luồng OAuth; test UI form trên :3000

**Files Created/Modified**
- backend: `database/models/FileSyncSource.ts`, `modules/filesync/connectors/{gdrive.connector,index}.ts`, `modules/filesync/services/{filesync-google-auth,filesync-source,filesync-engine}.service.ts`, `modules/filesync/controllers/filesync-google.controller.ts`, `modules/filesync/routes/{filesync-google,filesync-source}.routes.ts`, `modules/filesync/validators/filesync.validator.ts`, `modules/filesync/types/index.ts`, `index.ts`, `.env.example`
- frontend: `services/filesyncApi.ts`, `modules/filesync/{constants.ts,hooks/useFileSync.ts}`, `modules/filesync/components/{GDriveFields,StorageTargetFormModal,StorageTargetsTab}.tsx`


## FTPS + sửa import basic-ftp - Added 2026-10-21

**Trạng thái:** done

**Changes**
- [2026-10-21T00:00:00+07:00] - Sửa lỗi - done - `ftp.connector.ts` dùng `import ftp from 'basic-ftp'` nhưng thư viện chỉ có named export (`__esModule: true`, không `default`) → `ftp.Client` undefined, mọi kết nối FTP lỗi "Cannot read properties of undefined (reading 'Client')". Đổi sang `import * as ftp`
- [2026-10-21T00:00:00+07:00] - FTPS - done - cột `filesync_sources.ftp_tls_mode` (`explicit` | `implicit` | null) + `ftp_allow_self_signed` (mặc định false); connector truyền `secure` + `secureOptions.rejectUnauthorized=false` khi chấp nhận chứng chỉ tự ký; lỗi chứng chỉ → thông báo tiếng Việt gợi ý bật tuỳ chọn
- [2026-10-21T00:00:00+07:00] - Form - done - ô "Mã hoá" cho FTP (thường / tường minh / ngầm định — tự đổi cổng 21 ↔ 990), checkbox chứng chỉ tự ký
- [2026-10-21T00:00:00+07:00] - Kiểm tra - done - server ftp-srv thử (chứng chỉ tự ký): FTP thường, tường minh (từ chối cert tự ký / chấp nhận), ngầm định, sai mật khẩu; chép 2,5 MB qua engine (.part + đổi tên) và đọc tiếp từ giữa file cho cả 2 chế độ; tạo/sửa/test theo source_id qua API

**Files Created/Modified**
- backend: `database/models/FileSyncSource.ts`, `modules/filesync/connectors/{ftp.connector,index}.ts`, `modules/filesync/services/filesync-source.service.ts`, `modules/filesync/validators/filesync.validator.ts`, `modules/filesync/types/index.ts`
- frontend: `services/filesyncApi.ts`, `modules/filesync/components/StorageTargetFormModal.tsx`, `modules/filesync/constants.ts`


## Dọn kiến trúc FileSync cũ - Added 2026-10-21

**Trạng thái:** done

**Changes**
- [2026-10-21T00:00:00+07:00] - Kiểm tra trước khi xoá - done - 4 bảng cũ `filesync_destinations`, `filesync_rules`, `filesync_schedules`, `filesync_job_files` đều 0 dòng; frontend không còn gọi API destinations/rules/schedules
- [2026-10-21T00:00:00+07:00] - Backend - done - xoá model `FileSyncDestination`, `FileSyncRule`, `FileSyncSchedule`, `FileSyncJobFile`; repository/service/controller/route `filesync-destination`, `filesync-rule`, `filesync-schedule`; `createDestinationConnector`; schema/type cũ; mục `filesync_destinations` trong script xoay khoá
- [2026-10-21T00:00:00+07:00] - Model - done - `FileSyncRun.scheduleId` bỏ `references` tới `filesync_schedules` (DB cài mới không có bảng này); giữ cột `schedule_id`, `destination_id` cho lịch sử. **Bảng cũ vẫn còn trong DB** (sync alter không xoá) — xoá thủ công nếu muốn
- [2026-10-21T00:00:00+07:00] - Frontend - done - bỏ type/hàm API cũ; `syncDestination` (thực ra gọi `/filesync/jobs/:id/sync`) đổi tên `runJob`; bỏ `getJobsByDestination`, `getJob` không dùng
- [2026-10-21T00:00:00+07:00] - Kiểm tra - done - build 2 phía; API sources/jobs/runs 200, destinations 404; sync trên DB trống mới tạo đủ 19 bảng (DB thử đã xoá)

## Kiểm tra dung lượng đích + script xoá bảng cũ - Added 2026-10-21

**Trạng thái:** done

**Changes**
- [2026-10-21T00:00:00+07:00] - SFTP getDiskSpace - done - dùng `statvfs@openssh.com` (OpenSSH trên Linux/Windows) cho đường dẫn đích (mặc định `basePath` hoặc `/`); server không hỗ trợ → reject. FTP vẫn không hỗ trợ (không có lệnh chuẩn); S3/Shared Drive = không giới hạn; Drive cá nhân theo `storageQuota`
- [2026-10-21T00:00:00+07:00] - Engine - done - bước 6.5 trước khi chép: đọc dung lượng trống ở đích (timeout 15s), log "còn trống X · cần tối đa Y". Không đọc được → ghi chú rồi chép bình thường. Trong vòng chép, file lớn hơn phần còn trống (trừ dần theo byte đã chép) bị đánh lỗi "Đích không đủ dung lượng" ngay, không chép dở → run `partial`. Không chặn cả run vì file trùng tên có thể bị bỏ qua (`skip`)
- [2026-10-21T00:00:00+07:00] - `formatFileSize` trong engine thêm đơn vị TB
- [2026-10-21T00:00:00+07:00] - Script `npm run db:drop-legacy-filesync` (`src/scripts/drop-legacy-filesync-tables.ts`) - done - chạy thử in số dòng; `--apply` xoá 4 bảng cũ trong 1 transaction (CASCADE chỉ gỡ khoá ngoại, không xoá dữ liệu bảng khác); bảng còn dữ liệu → dừng trừ khi `--force`
- [2026-10-21T00:00:00+07:00] - Kiểm tra - done - statvfs với SFTP giả (4/4); engine với connector giả: đích còn 2,5 MB + 3 file 1 MB → 2 chép, 1 lỗi thiếu dung lượng, run partial; đủ chỗ / không giới hạn / không đọc được → chép đủ (5/5). Script xoá bảng: DB tạm có dữ liệu → dừng; rỗng → xoá 4 bảng, `filesync_runs` giữ nguyên dữ liệu (DB tạm đã xoá). DB dev: chạy thử thấy 4 bảng đều 0 dòng, **chưa chạy `--apply`** (để người dùng tự chạy)

**Files Created/Modified**
- backend: `modules/filesync/connectors/sftp.connector.ts`, `modules/filesync/services/filesync-engine.service.ts`, `scripts/drop-legacy-filesync-tables.ts` (mới), `package.json`
