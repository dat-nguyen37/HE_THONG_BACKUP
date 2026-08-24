# 10 - FileSync Module

> Auto-sync files from cloud sources (SFTP, S3) to destinations on schedule.
> Supports file filtering by type/source and auto-organize into directory templates.

---

## Overview

**Mục tiêu:** Xây dựng module cho phép cấu hình và tự động đồng bộ file từ nhiều nguồn cloud về các máy đích khác nhau.

**Chức năng chính:**
1. Quản lý nguồn lưu trữ cloud (Cloud Sources) - SFTP/FTP, S3/S3-compatible
2. Quản lý máy đích nhận file (Destinations) - SFTP/FTP target servers
3. Cấu hình quy tắc lọc loại file theo từng máy đích
4. Thiết lập lịch chạy tự động (Schedule)
5. Theo dõi lịch sử chạy & nhật ký (Logs)

**Tech Stack:**
- Backend: Node.js + Express + Sequelize
- SFTP/FTP: `ssh2` (SFTP), `basic-ftp` (FTP)
- S3: `@aws-sdk/client-s3`
- Scheduler: `node-cron`
- Frontend: React module `modules/filesync/`

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────────────┐
│                          FILESYNC SYSTEM                                  │
│                                                                          │
│  ┌─────────────┐      ┌──────────────┐      ┌─────────────────────┐     │
│  │ Cloud       │      │ Sync Engine  │      │ Destinations        │     │
│  │ Sources     │─────▶│ (pull files) │─────▶│ (SFTP/FTP targets)  │     │
│  │ - SFTP/FTP  │      │              │      │                     │     │
│  │ - S3        │      │ - Filter     │      │ - Rules per dest    │     │
│  └─────────────┘      │ - Schedule   │      │ - Path templates    │     │
│                       │ - Retry      │      └─────────────────────┘     │
│                       └──────────────┘                                   │
│                              │                                           │
│                              ▼                                           │
│                       ┌──────────────┐                                   │
│                       │ Job History  │                                   │
│                       │ & Logs       │                                   │
│                       └──────────────┘                                   │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## Database Schema

### Table: `filesync_sources`

Nguồn lưu trữ cloud mà hệ thống đang dùng.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Primary key |
| name | VARCHAR(255) | Tên gợi nhớ (VD: "SFTP Production") |
| type | ENUM('sftp', 'ftp', 's3') | Loại nguồn |
| host | VARCHAR(255) | IP/hostname (SFTP/FTP) hoặc endpoint (S3) |
| port | INTEGER | Port (SFTP: 22, FTP: 21, S3: null) |
| username | VARCHAR(255) | Username (SFTP/FTP) hoặc access key (S3) |
| password_encrypted | TEXT | Password/access key (AES-256-GCM) |
| password_iv | VARCHAR(255) | IV for decryption |
| password_tag | VARCHAR(255) | Auth tag for decryption |
| private_key_encrypted | TEXT | Private key content (SFTP key auth, nullable) |
| private_key_iv | VARCHAR(255) | |
| private_key_tag | VARCHAR(255) | |
| bucket | VARCHAR(255) | S3 bucket name (nullable) |
| region | VARCHAR(100) | S3 region (nullable) |
| base_path | VARCHAR(1000) | Thư mục gốc (SFTP/FTP) |
| is_active | BOOLEAN | Bật/tắt |
| last_synced_at | TIMESTAMP | Lần sync cuối |
| created_by | UUID (FK → users) | User tạo |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### Table: `filesync_destinations`

Máy đích nhận file được kéo về.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Primary key |
| name | VARCHAR(255) | Tên gợi nhớ |
| type | ENUM('sftp', 'ftp') | Giao thức kết nối |
| host | VARCHAR(255) | IP/hostname |
| port | INTEGER | Port |
| username | VARCHAR(255) | Username |
| password_encrypted | TEXT | Password (AES-256-GCM) |
| password_iv | VARCHAR(255) | |
| password_tag | VARCHAR(255) | |
| private_key_encrypted | TEXT | Private key (nullable) |
| private_key_iv | VARCHAR(255) | |
| private_key_tag | VARCHAR(255) | |
| base_path | VARCHAR(1000) | Đường dẫn lưu mặc định |
| conflict_strategy | ENUM('overwrite', 'skip', 'rename') | Xử lý trùng tên |
| is_active | BOOLEAN | Bật/tắt |
| last_synced_at | TIMESTAMP | |
| created_by | UUID (FK → users) | User tạo |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### Table: `filesync_rules`

Quy tắc lọc loại file theo từng máy đích.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Primary key |
| destination_id | UUID (FK → sync_destinations) | Máy đích |
| source_id | UUID (FK → cloud_sources, nullable) | Nguồn cụ thể (null = tất cả) |
| name | VARCHAR(255) | Tên quy tắc |
| file_pattern | VARCHAR(500) | Pattern file (VD: `*.pdf`, `image/*`, `*.mp4`) |
| sub_directory | VARCHAR(500) | Thư mục con lưu riêng (hỗ trợ template) |
| is_active | BOOLEAN | Bật/tắt |
| priority | INTEGER | Thứ tự ưu tiên |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

**Template sub_directory:**
- `{source_name}` - Tên nguồn
- `{yyyy}` - Năm
- `{mm}` - Tháng
- `{dd}` - Ngày
- VD: `{source_name}/{yyyy}/{mm}/{dd}` → `sftp-prod/2024/01/15`

### Table: `filesync_schedules`

Lịch chạy tự động.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Primary key |
| destination_id | UUID (FK → sync_destinations) | Máy đích |
| cron_expression | VARCHAR(100) | Cron pattern (VD: `0 */6 * * *`) |
| is_active | BOOLEAN | Bật/tắt |
| last_run_at | TIMESTAMP | Chạy gần nhất |
| next_run_at | TIMESTAMP | Chạy kế tiếp |
| created_by | UUID (FK → users) | User tạo |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### Table: `filesync_jobs`

Lịch sử các lượt chạy sync.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Primary key |
| schedule_id | UUID (FK → sync_schedules, nullable) | Lịch chạy (nếu chạy tự động) |
| destination_id | UUID (FK → sync_destinations) | Máy đích |
| status | ENUM('running', 'completed', 'failed', 'partial') | Trạng thái |
| started_at | TIMESTAMP | Bắt đầu |
| completed_at | TIMESTAMP | Kết thúc |
| total_files | INTEGER | Tổng số file |
| success_files | INTEGER | Thành công |
| failed_files | INTEGER | Lỗi |
| created_by | UUID (nullable) | User chạy thủ công |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### Table: `filesync_job_files`

Chi tiết từng file trong 1 lượt chạy.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID (PK) | Primary key |
| job_id | UUID (FK → sync_jobs) | Lượt chạy |
| source_id | UUID (FK → cloud_sources) | Nguồn lấy file |
| file_name | VARCHAR(1000) | Tên file |
| file_size | BIGINT | Kích thước (bytes) |
| source_path | VARCHAR(2000) | Đường dẫn nguồn |
| dest_path | VARCHAR(2000) | Đường dẫn đích |
| status | ENUM('pending', 'transferring', 'completed', 'failed') | Trạng thái |
| error_message | TEXT | Lỗi (nếu có) |
| retry_count | INTEGER | Số lần thử lại |
| started_at | TIMESTAMP | Bắt đầu transfer |
| completed_at | TIMESTAMP | Kết thúc |
| created_at | TIMESTAMP | |

---

## Backend

### Dependencies

```bash
cd backend && npm install basic-ftp @aws-sdk/client-s3 node-cron
# ssh2 đã có từ module SSH Server
```

### Files cần tạo

```
backend/src/
  types/
    filesync.types.ts            ← Request/Response types
  database/models/
    FileSyncSource.ts            ← Sequelize model
    FileSyncDestination.ts       ← Sequelize model
    FileSyncRule.ts              ← Sequelize model
    FileSyncSchedule.ts          ← Sequelize model
    FileSyncJob.ts               ← Sequelize model
    FileSyncJobFile.ts           ← Sequelize model
  validators/
    filesync.validator.ts        ← Joi validation schemas
  services/
    filesync.service.ts          ← Core: CRUD operations
    filesync-engine.service.ts   ← Core: Sync engine (pull + transfer)
    filesync-schedule.service.ts ← Core: Cron scheduler
    source-connectors/
      sftp.connector.ts          ← SFTP client wrapper
      ftp.connector.ts           ← FTP client wrapper
      s3.connector.ts            ← S3 client wrapper
      index.ts                   ← Factory pattern
  controllers/
    filesync.controller.ts       ← HTTP handlers
  routes/
    filesync.routes.ts           ← API routes
```

### Files cần sửa

```
backend/src/
  database/models/index.ts    ← Register all filesync models
  index.ts                    ← Register filesync routes + start scheduler
```

---

## API Endpoints

### Cloud Sources

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/filesync/sources` | Tạo nguồn mới |
| GET | `/api/filesync/sources` | Danh sách nguồn |
| GET | `/api/filesync/sources/:id` | Chi tiết nguồn |
| PUT | `/api/filesync/sources/:id` | Cập nhật nguồn |
| DELETE | `/api/filesync/sources/:id` | Xóa nguồn |
| POST | `/api/filesync/sources/test` | Test kết nối (không lưu) |

### Sync Destinations

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/filesync/destinations` | Tạo máy đích |
| GET | `/api/filesync/destinations` | Danh sách máy đích |
| GET | `/api/filesync/destinations/:id` | Chi tiết máy đích |
| PUT | `/api/filesync/destinations/:id` | Cập nhật |
| DELETE | `/api/filesync/destinations/:id` | Xóa |
| POST | `/api/filesync/destinations/test` | Test kết nối |
| GET | `/api/filesync/destinations/:id/disk` | Kiểm tra dung lượng trống |

### Sync Rules

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/filesync/destinations/:id/rules` | Thêm quy tắc |
| GET | `/api/filesync/destinations/:id/rules` | Danh sách quy tắc |
| PUT | `/api/filesync/rules/:id` | Cập nhật quy tắc |
| DELETE | `/api/filesync/rules/:id` | Xóa quy tắc |

### Schedules

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/filesync/schedules` | Tạo lịch chạy |
| GET | `/api/filesync/schedules` | Danh sách lịch |
| PUT | `/api/filesync/schedules/:id` | Cập nhật lịch |
| DELETE | `/api/filesync/schedules/:id` | Xóa lịch |
| POST | `/api/filesync/schedules/:id/run` | Chạy ngay (thủ công) |

### Job History

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/filesync/jobs` | Lịch sử chạy |
| GET | `/api/filesync/jobs/:id` | Chi tiết lượt chạy |
| GET | `/api/filesync/jobs/:id/files` | Danh sách file trong lượt chạy |

---

## Sync Engine Flow

```
1. Schedule triggers → Find destinations with active schedules
   ↓
2. For each destination:
   a. Load sync rules (active only, sorted by priority)
   b. For each rule:
      - Connect to source (SFTP/S3)
      - List files matching pattern
      - Compare with previously synced files (skip duplicates)
      - Filter new files only
   ↓
3. For each new file:
   a. Check disk space on destination (if supported)
   b. Download from source
   c. Upload to destination with conflict strategy
   d. Log result (success/fail)
   ↓
4. Retry failed files:
   - 1st retry: 1 minute
   - 2nd retry: 5 minutes
   - 3rd retry: 15 minutes
   - Max 3 retries per file
   ↓
5. Update job summary + last_synced_at
```

---

## Frontend

### Module Structure

```
frontend/src/modules/filesync/
  pages/
    SourcesPage.tsx              - Quản lý nguồn cloud
    DestinationsPage.tsx         - Quản lý máy đích
    SchedulesPage.tsx            - Quản lý lịch chạy
    JobsPage.tsx                 - Lịch sử chạy
  components/
    SourceCard.tsx               - Card nguồn
    SourceFormModal.tsx          - Form thêm/sửa nguồn
    DestinationCard.tsx          - Card máy đích
    DestinationFormModal.tsx     - Form thêm/sửa máy đích
    RuleList.tsx                 - Danh sách quy tắc
    RuleFormModal.tsx            - Form thêm/sửa quy tắc
    ScheduleFormModal.tsx        - Form thêm/sửa lịch
    JobList.tsx                  - Bảng lịch sử chạy
    JobDetailModal.tsx           - Chi tiết lượt chạy
    FileTransferProgress.tsx     - Progress bar khi sync
  types/
    index.ts                    - FileSync types
  hooks/
    useSources.ts               - Hook source CRUD
    useDestinations.ts          - Hook destination CRUD
    useSchedules.ts             - Hook schedule CRUD
    useJobs.ts                  - Hook job history
```

### Frontend Routes (App.tsx)

```
/filesync/sources      - SourcesPage
/filesync/destinations - DestinationsPage
/filesync/schedules    - SchedulesPage
/filesync/jobs         - JobsPage
```

---

## Implementation Phases

### Phase 1: Backend Foundation
1. Install dependencies (`basic-ftp`, `@aws-sdk/client-s3`, `node-cron`)
2. Create database models (6 tables)
3. Register models in `index.ts`
4. Create `filesync.types.ts`
5. Create `filesync.validator.ts`
6. Create `filesync.service.ts` (CRUD operations)

### Phase 2: Source Connectors
1. Create `sftp.connector.ts` (using ssh2)
2. Create `ftp.connector.ts` (using basic-ftp)
3. Create `s3.connector.ts` (using @aws-sdk/client-s3)
4. Create factory pattern in `index.ts`

### Phase 3: Sync Engine
1. Create `filesync-engine.service.ts` (core sync logic)
2. Implement file listing + filtering
3. Implement transfer with conflict strategy
4. Implement retry mechanism

### Phase 4: Scheduler
1. Create `filesync-schedule.service.ts`
2. Implement cron-based scheduling
3. Implement manual trigger (run now)

### Phase 5: API Layer
1. Create `filesync.controller.ts`
2. Create `filesync.routes.ts`
3. Register routes in `index.ts`

### Phase 6: Frontend - Sources
1. Create `filesyncApi.ts`
2. Create `SourcesPage.tsx`
3. Create `SourceCard.tsx` + `SourceFormModal.tsx`

### Phase 7: Frontend - Destinations
1. Create `DestinationsPage.tsx`
2. Create `DestinationCard.tsx` + `DestinationFormModal.tsx`
3. Create `RuleList.tsx` + `RuleFormModal.tsx`

### Phase 8: Frontend - Schedules & Jobs
1. Create `SchedulesPage.tsx`
2. Create `ScheduleFormModal.tsx`
3. Create `JobsPage.tsx`
4. Create `JobList.tsx` + `JobDetailModal.tsx`

---

## Security Considerations

- Passwords/access keys được encrypt AES-256-GCM trước khi lưu DB
- Credentials KHÔNG bao giờ được return qua API response
- Test connection endpoint không lưu credentials
- Tất cả endpoints yêu cầu authentication (JWT)
- Rate limiting cho sync operations
- File size limits configurable per destination

---

## Configuration

```env
# .env
FILESYNC_MAX_CONCURRENT_TRANSFERS=5
FILESYNC_MAX_FILE_SIZE_MB=5000
FILESYNC_RETRY_MAX_ATTEMPTS=3
FILESYNC_RETRY_DELAYS_MS=60000,300000,900000
```

---

## Verification Checklist

- [ ] Tạo cloud source (SFTP) → Test connection thành công
- [ ] Tạo cloud source (S3) → Test connection thành công
- [ ] Tạo destination → Test connection thành công
- [ ] Tạo sync rule → File matching pattern được detect
- [ ] Tạo schedule → Job chạy tự động đúng giờ
- [ ] Chạy thủ công (Run Now) → Files được sync
- [ ] Conflict strategy overwrite → File ghi đè
- [ ] Conflict strategy skip → File bị bỏ qua
- [ ] Conflict strategy rename → File đổi tên tự động
- [ ] Retry mechanism → Files lỗi được thử lại
- [ ] Job history → Hiển thị đúng thống kê
- [ ] File detail → Hiển thị trạng thái từng file
- [ ] Disk space check → Cảnh báo khi thiếu dung lượng
