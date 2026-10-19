# DECISIONS.md - Auth Module

> Ghi lại các quyết định quan trọng trong quá trình phát triển Auth Module.
> Format: Bối cảnh → Quyết định → Lý do → File liên quan

---

## [Cấu trúc thư mục: Frontend/Backend riêng biệt]

- **Bối cảnh:** Cần tổ chức code theo mô hình client-server rõ ràng
- **Quyết định:** Tạo 2 thư mục `frontend/` và `backend/` riêng biệt
- **Lý do:**
  - Tách biệt code React (frontend) và Express.js (backend)
  - Dễ quản lý dependencies riêng
  - Deploy linh hoạt (có thể tách server riêng)
- **File liên quan:** Root directory

---

## [Framework selections]

- **Bối cảnh:** Lựa chọn framework cho dự án
- **Quyết định:**
  - Backend: Express.js + TypeScript
  - Frontend: React + TypeScript + Tailwind CSS
- **Lý do:**
  - Express.js: Lightweight, phổ biến, dễ maintain
  - React + Tailwind: Fast development, responsive UI
  - TypeScript: Type safety cho cả 2 bên
- **File liên quan:** `backend/`, `frontend/`

---

## [JWT Token Strategy]

- **Bối cảnh:** Cần implement JWT authentication an toàn
- **Quyết định:**
  - Access Token: 15 phút, chứa userId/username/role
  - Refresh Token: 7 ngày (30 ngày nếu remember me)
  - Token versioning để revoke token
- **Lý do:**
  - Access token ngắn giảm thiểu rủi ro nếu bị đánh cắp
  - Refresh token dài giúp user không cần đăng nhập lại thường xuyên
  - Token versioning cho phép revoke tất cả token của user
- **File liên quan:** `backend/src/services/token.service.ts`, `backend/src/services/auth.service.ts`

---

## [Password Hashing Strategy]

- **Bối cảnh:** Lưu trữ password an toàn
- **Quyết định:** Dùng bcrypt với 10 salt rounds
- **Lý do:**
  - bcrypt là industry standard cho password hashing
  - 10 salt rounds đủ an toàn mà không quá chậm
  - bcryptjs (pure JS) dễ cài đặt, không cần native dependencies
- **File liên quan:** `backend/src/services/password.service.ts`

---

## [Account Lockout Policy]

- **Bối cảnh:** Prevent brute force attacks
- **Quyết định:** Khóa tài khoản 15 phút sau 5 lần đăng nhập sai liên tiếp
- **Lý do:**
  - 5 lần là hợp lý (user có thể nhập sai vài lần)
  - 15 phút đủ dài để ngăn attack nhưng không quá khó chịu
  - Tự động unlock sau khi hết thời gian khóa
- **File liên quan:** `backend/src/services/auth.service.ts`

---

## [Database Schema Design]

- **Bối cảnh:** Cần lưu trữ thông tin auth
- **Quyết định:** Tạo 3 bảng chính:
  - `users`: Thông tin người dùng
  - `refresh_tokens`: Lưu refresh tokens (cho phép revoke)
  - `login_history`: Audit log lịch sử đăng nhập
- **Lý do:**
  - Bảng riêng cho refresh tokens giúp revoke linh hoạt
  - Login history cần cho audit và detect brute force
  - UUID primary key an toàn hơn integer
- **File liên quan:** `backend/database/migrations/001_create_auth_tables.sql`

---

## [Token Storage Strategy]

- **Bối cảnh:** Lưu trữ JWT tokens ở client
- **Quyết định:**
  - Access Token: Memory (React state/context)
  - Refresh Token: HttpOnly cookie (production) hoặc localStorage (dev)
- **Lý do:**
  - Memory an toàn nhất (không bị XSS)
  - HttpOnly cookie ngăn theft qua JavaScript
  - localStorage dễ dùng cho development
- **File liên quan:** Frontend implementation

---

## [ORM: Sequelize instead of Raw SQL]

- **Bối cảnh:** Cần kết nối database và thực hiện CRUD operations
- **Quyết định:** Sử dụng Sequelize ORM thay vì raw SQL queries
- **Lý do:**
  - **Auto-create database:** Sequelize tự động tạo database nếu chưa có
  - **Auto-sync models:** Tự động tạo/cập nhật bảng khi thay đổi model
  - **Type safety:** TypeScript interfaces cho database records
  - **Associations:** Dễ quản lý relationships giữa các bảng
  - **Hooks:** Tự động hash password trước khi lưu (beforeCreate/beforeUpdate)
  - **Query builder:** Dễ viết query phức tạp mà không cần SQL string
  - **Migration support:** Hỗ trợ migrations nếu cần
- **Cài đặt:**
  ```bash
  npm install sequelize pg pg-hstore
  ```
- **File liên quan:**
  - `backend/src/database/config.ts` - Database connection
  - `backend/src/database/models/` - Sequelize models
  - `backend/src/database/models/User.ts` - User model
  - `backend/src/database/models/RefreshToken.ts` - RefreshToken model
  - `backend/src/database/models/LoginHistory.ts` - LoginHistory model

---

## [Auto-Create Database Strategy]

- **Bối cảnh:** Developers không cần setup database thủ công
- **Quyết định:** Sequelize tự động tạo database và tables khi start server
- **Lý do:**
  - **Developer experience:** Không cần chạy SQL scripts thủ công
  - **One command:** Chỉ cần `npm run dev` là server chạy
  - **Auto-migration:** Tự động sync models với database
  - **Seed data:** Tự động tạo admin user lần đầu chạy
- **Cách hoạt động:**
  1. Server kết nối PostgreSQL
  2. Kiểm tra database có tồn tại không
  3. Nếu chưa có → tạo database mới
  4. Sync tất cả models (tạo bảng)
  5. Seed admin user nếu chưa có
- **File liên quan:**
  - `backend/src/database/config.ts` - initializeDatabase()
  - `backend/src/index.ts` - startServer()

---

## [MinIO thay vì AWS S3]

- **Bối cảnh:** Cần lưu trữ file backup trên object storage
- **Quyết định:** Dùng MinIO (self-hosted, S3-compatible) thay vì AWS S3
- **Lý do:**
  - MinIO tương thích S3 API → dùng chung AWS SDK v3
  - Self-hosted → kiểm soát data, không phụ thuộc cloud
  - Docker compose dễ setup và manage
  - Free, không có chi phí storage
- **File liên quan:**
  - `backend/src/config/minio.ts` - MinIO/S3 client config
  - `docker-compose.yml` - MinIO container

---

## [Backup Flow: Dump → MinIO → Delete Temp]

- **Bối cảnh:** Cần lưu file backup lên MinIO thay vì local disk
- **Quyết định:** Dump database → lưu temp file → upload MinIO → xóa temp file
- **Lý do:**
  - Không tốn dung lượng ổ đĩa server
  - File được distribute trên MinIO cluster
  - Temp file tự động cleanup sau upload
  - Nếu upload fail, temp file vẫn giữ lại để retry
- **File liên quan:**
  - `backend/src/services/backup.service.ts` - executeBackup()

---

## [Restore: 2-step Confirmation + Safety Snapshot]

- **Bối cảnh:** Restore có thể overwrite dữ liệu production
- **Quyết định:** Yêu cầu 2-step confirmation + tạo safety snapshot trước khi restore
- **Lý do:**
  - 2-step confirmation: User phải gõ đúng tên database để confirm
  - Safety snapshot: Backup target database trước khi restore
  - Nếu restore fail, có thể rollback từ safety snapshot
  - Detailed logging tại mỗi stage để audit
- **File liên quan:**
  - `backend/src/services/restore.service.ts` - processRestore()
  - `frontend/src/pages/RestorePage.tsx` - Create modal

---

## [Database Types: PostgreSQL, MySQL, MongoDB, MSSQL]

- **Bối cảnh:** Cần hỗ trợ nhiều loại database
- **Quyết định:** Hỗ trợ 4 loại: PostgreSQL, MySQL, MongoDB, MSSQL (bỏ Redis)
- **Lý do:**
  - PostgreSQL: Database chính cho dự án
  - MySQL: Phổ biến, nhiều hệ thống sử dụng
  - MongoDB: NoSQL phổ biến
  - MSSQL: Enterprise environment
  - Redis: Không cần backup (in-memory cache)
- **File liên quan:**
  - `backend/src/types/connection.types.ts` - DatabaseType
  - `backend/src/services/database-tester.service.ts` - Test connections

---

## [API Response Unwrapping]

- **Bối cảnh:** Backend trả về `{ success, data }` nhưng frontend cần unwrapped data
- **Quyết định:** API services tự unwrap `res.data` trước khi return
- **Lý do:**
  - Pages không cần `.data`到处
  - Code sạch hơn, dễ đọc hơn
  - Consistent pattern across all API services
- **File liên quan:**
  - `frontend/src/services/connectionsApi.ts`
  - `frontend/src/services/backupsApi.ts`
  - `frontend/src/services/filesApi.ts`

---

## [Dashboard: Empty State vs Overview State]

- **Bối cảnh:** Dashboard cần hiển thị khác nhau khi có/không có data
- **Quyết định:** 2 states riêng biệt: Empty (Getting Started) và Overview (with data)
- **Lý do:**
  - Empty state: Hướng dẫn user 3 bước bắt đầu (Add Connection → Create Backup → Setup Schedules)
  - Overview state: 4 stat cards, storage chart, recent activity
  - Kiểm tra `totalConnections > 0` để quyết định hiển thị state nào
- **File liên quan:**
  - `frontend/src/pages/DashboardPage.tsx`

---

## [Dashboard Stats: Real-time từ DB]

- **Bối cảnh:** Dashboard cần hiển thị thống kê realtime
- **Quyết định:** Query trực tiếp từ database, không cache (đơn giản)
- **Lý do:**
  - Hiện tại data ít → query nhanh
  - Sau có thể thêm Redis cache nếu cần
  - Polling 30s từ frontend để cập nhật
- **File liên quan:**
  - `backend/src/services/dashboard.service.ts`

---

## [File Tree: Connection → Files hierarchy]

- **Bối cảnh:** Hiển thị file backup dễ quản lý
- **Quyết định:** Tree view: Connection (type + name + databaseName) → Files
- **Lý do:**
  - Phù hợp cấu trúc MinIO: `{type}/{databaseName}/{filename}`
  - Dễ thấy每个database có bao nhiêu files
  - Có thể expand/collapse từng connection
  - Hiển thị retention days trên mỗi connection
- **File liên quan:**
  - `backend/src/services/file.service.ts` - getTree()
  - `frontend/src/pages/FilesPage.tsx`

---

## [Retention Policy per Connection]

- **Bối cảnh:** Cần tự động xóa file backup cũ
- **Quyết định:** Thêm field `retentionDays` vào Connection model, API POST /files/retention
- **Lý do:**
  - Mỗi database có nhu cầu khác nhau (prod: 30 ngày, dev: 7 ngày)
  - Auto-delete khi chạy retention job
  - User có thể cấu hình retention trên từng connection
  - Default 30 ngày
- **File liên quan:**
  - `backend/src/database/models/Connection.ts` - retentionDays
  - `backend/src/services/file.service.ts` - applyRetention()

---

## [Delete files from MinIO]

- **Bối cảnh:** Cần xóa file backup không chỉ trên DB mà còn trên MinIO
- **Quyết định:** DELETE /api/files/:id xóa cả DB record và MinIO object
- **Lý do:**
  - Giải phóng dung lượng MinIO
  - Consistent: không có file orphan trên MinIO
  - Hỗ trợ xóa hàng loạt theo connection
- **File liên quan:**
  - `backend/src/services/file.service.ts` - delete(), deleteByConnection()

---

## [Retention Config: Per-connection + File types]

- **Bối cảnh:** Cần cấu hình thời gian sống file backup riêng cho từng database
- **Quyết định:** Tạo RetentionConfig model với connectionId, retentionDays, fileTypes
- **Lý do:**
  - Mỗi database có nhu cầu khác nhau (prod: 90 ngày, dev: 7 ngày)
  - Có thể lọc theo file type (.sql, .dump, .gz, etc.)
  - Active/inactive toggle để bật/tắt mà không xóa config
  - Hiển thị trên Files page với tab riêng
  - Last run info: thời gian chạy cuối + số file đã xóa
- **File liên quan:**
  - `backend/src/database/models/RetentionConfig.ts`
  - `backend/src/services/retention.service.ts`
  - `frontend/src/pages/FilesPage.tsx` - Retention tab

---

## [Background Scheduler for Scheduled Backups]

- **Bối cảnh:** Schedule có `nextRunAt` nhưng backup không được execute khi đến hạn. Frontend hiển thị "Overdue" nhưng không có file backup nào được tạo.
- **Quyết định:** Tạo `scheduler.service.ts` với background scheduler chạy mỗi 60 giây để kiểm tra và thực thi backup theo lịch.
- **Lý do:**
  - Không có scheduler → scheduled backups không bao giờ chạy
  - Dùng `setInterval` mỗi 60s để check schedules due
  - Mỗi schedule chạy xong tự động tính `nextRunAt` tiếp theo
  - Handle errors: tăng `consecutiveFailures`, lưu `lastErrorMessage`
  - Graceful shutdown khi server stop
- **File liên quan:**
  - `backend/src/services/scheduler.service.ts` - Background scheduler
  - `backend/src/index.ts` - Start scheduler on server boot

---

## [Email Notification: Nodemailer + Per-recipient Preferences]

- **Bối cảnh:** Cần gửi thông báo email khi backup/restore thành công hoặc thất bại
- **Quyết định:** Dùng Nodemailer với 3 bảng config: `email_configs` (SMTP), `email_recipients` (người nhận), `notification_preferences` (tùy chọn)
- **Lý do:**
  - Nodemailer: phổ biến, support mọi SMTP provider, free
  - Mỗi user cấu hình SMTP riêng (self-hosted, không phụ thuộc service)
  - Mỗi recipient có thể chọn loại thông báo muốn nhận (backup success, failure, restore...)
  - Notification service chỉ gửi email, KHÔNG block backup/restore process
  - Email templates HTML inline CSS, mobile-friendly
- **File liên quan:**
  - `backend/src/services/email.service.ts` - Gửi email qua SMTP
  - `backend/src/services/email-config.service.ts` - CRUD SMTP config
  - `backend/src/services/email-recipient.service.ts` - CRUD recipients
  - `backend/src/services/notification.service.ts` - Logic thông báo + templates
  - `backend/src/database/models/EmailConfig.ts`
  - `backend/src/database/models/EmailRecipient.ts`
  - `backend/src/database/models/NotificationPreference.ts`
  - `frontend/src/pages/SettingsPage.tsx` - Settings UI (3 tabs)

---

## [Email Notification: Fire-and-forget Pattern]

- **Bối cảnh:** Gửi email có thể chậm (network timeout) hoặc fail (SMTP error)
- **Quyết định:** Gửi email async, không await trong backup/restore flow chính
- **Lý do:**
  - Backup/restore không nên bị block bởi email sending
  - Email failure không ảnh hưởng đến backup success
  - Log lỗi nhưng không throw exception
  - User vẫn nhận được backup file dù email không gửi được
- **File liên quan:**
  - `backend/src/services/notification.service.ts` - try/catch wrap
  - `backend/src/services/backup.service.ts` - notification calls
  - `backend/src/services/restore.service.ts` - notification calls
  - `backend/src/services/scheduler.service.ts` - notification calls

---

## [SMTP Password Encryption]

- **Bối cảnh:** Cần lưu trữ SMTP password an toàn trong database
- **Quyết định:** Dùng AES-256-GCM (giống connection passwords), reuse encryption.service.ts
- **Lý do:**
  - Consistent với cách lưu password database connections
  - Reuse code, không cần thêm dependency
  - Password chỉ decrypt khi gửi email, không bao giờ log hay return qua API
- **File liên quan:**
  - `backend/src/services/email-config.service.ts` - encrypt/decrypt
  - `backend/src/services/encryption.service.ts` - AES-256-GCM

---

## [Backup Checksum: SHA256 Verification]

- **Bối cảnh:** Cần đảm bảo tính toàn vẹn của file backup, phát hiện file bị corrupt hoặc bị sửa đổi
- **Quyết định:** Tính SHA256 checksum khi backup và verify khi restore. Checksum mismatch → FAIL restore
- **Lý do:**
  - SHA256 là standard industry cho file integrity verification
  - Tính checksum từ buffer trước khi upload MinIO (không cần đọc lại file)
  - Khi restore: verify checksum, nếu mismatch → throw error `CHECKSUM_MISMATCH` → Restore FAILED
  - KHÔNG cho restore tiếp khi checksum sai (an toàn data)
  - Backup cũ không có checksum vẫn restore được (backward compatible)
- **Flow:**
  - Backup: Read file → Calculate SHA256 → Upload MinIO → Save checksum to DB
  - Restore: Download file → Calculate SHA256 → Compare with DB
    - Match → Continue restore
    - Mismatch → FAIL restore, hiển thị lỗi trên trang detail
- **File liên quan:**
  - `backend/src/utils/checksum.ts` - SHA256 utilities
  - `backend/src/database/models/Backup.ts` - checksum field
  - `backend/src/services/backup.service.ts` - calculate checksum
  - `backend/src/services/scheduler.service.ts` - calculate checksum
  - `backend/src/services/restore.service.ts` - verify checksum
  - `backend/database/migrations/005_add_checksum_to_backups.sql`

---

## [2FA: TOTP with speakeasy + Backup Codes]

- **Bối cảnh:** Cần tăng cường bảo mật cho tài khoản bằng xác thực 2 lớp (2FA)
- **Quyết định:** Dùng TOTP (Time-based One-Time Password) với library speakeasy, backup codes dự phòng
- **Lý do:**
  - TOTP là standard industry cho 2FA (Google Authenticator, Authy, etc.)
  - speakeasy: phổ biến, dễ dùng, support TOTP/HOTP
  - Backup codes: 8 mã dự phòng, hash bcrypt, mỗi code dùng 1 lần
  - Secret được encrypt AES-256-GCM (reuse encryption.service.ts)
- **Flow:**
  - Setup: Generate secret → QR code → User verify TOTP → Enable 2FA
  - Login: Password ✓ → Check 2FA → If enabled → Verify TOTP → Return tokens
  - Backup: Nếu TOTP fail → Dùng backup code → Code bị xóa sau khi dùng
- **File liên quan:**
  - `backend/src/services/two-factor.service.ts` - Logic 2FA
  - `backend/src/database/models/TwoFactorConfig.ts` - Model
  - `frontend/src/components/auth/TwoFactorSetup.tsx` - Setup UI
  - `frontend/src/components/auth/TwoFactorVerify.tsx` - Login verify UI
  - `plan/08-two-factor-authentication-plan.md` - Chi tiết plan

---

## [Alert System: Auto-generate Alerts for Backup/Restore Events]

- **Bối cảnh:** Cần hệ thống cảnh báo tự động khi có sự kiện quan trọng (backup fail, restore fail, storage warning)
- **Quyết định:** Tạo bảng `alerts` + alert service, tự động tạo alerts khi backup/restore fail
- **Lý do:**
  - User cần biết khi nào có vấn đề mà không cần check từng backup
  - Alerts giúp detect issues nhanh hơn là check logs thủ công
  - Dashboard hiển thị unread count để user thấy có vấn đề
  - Logs page để xem chi tiết tất cả alerts
- **Alert Types:**
  - `backup_failed` (error): Backup thất bại
  - `restore_failed` (error): Restore thất bại
  - `no_backup` (warning): Chưa có backup X ngày
  - `storage_warning` (warning): Dung lượng > 80%
- **Flow:**
  - Backup fail → alertService.create() → Lưu DB → Dashboard hiển thị count
  - User vào Logs page → Xem chi tiết alerts → Mark as read / Dismiss
- **File liên quan:**
  - `backend/src/database/models/Alert.ts` - Model
  - `backend/src/services/alert.service.ts` - Service
  - `backend/src/controllers/alert.controller.ts` - Controller
  - `backend/src/routes/alert.routes.ts` - Routes
  - `backend/src/services/backup.service.ts` - Tạo alert khi backup fail
  - `backend/src/services/restore.service.ts` - Tạo alert khi restore fail
  - `backend/src/services/dashboard.service.ts` - Đếm unread alerts
  - `frontend/src/services/alertsApi.ts` - API service
  - `frontend/src/components/AlertDropdown.tsx` - Header dropdown
  - `frontend/src/pages/LogsPage.tsx` - Logs page với pagination

---

## [Backend: Paginated API Response Pattern]

- **Bối cảnh:** Một số API trả về array lớn, frontend cần phân trang nhưng backend chỉ trả về data không có total
- **Quyết định:** Tất cả list APIs trả về format `{ items, total, page, totalPages }` thay vì array thuần
- **Lý do:**
  - Frontend hiển thị pagination controls (trang X / Y)
  - React Query cache theo page number
  - Consistent pattern cho tất cả list endpoints
  - Backend dùng `findAndCountAll` của Sequelize để lấy total
- **Response Format:**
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
- **Files đã áp dụng:**
  - `backend/src/repositories/restore.repository.ts` - findAndCountAll
  - `backend/src/services/restore.service.ts` - Paginated return
  - `backend/src/controllers/restore.controller.ts` - Paginated response
  - `frontend/src/services/restoresApi.ts` - PaginatedRestores type

---

## [Backend: Module-based Folder Structure]

- **Bối cảnh:** Codebase có nhiều modules (connection, backup, ssh, filesync...) nhưng tất cả repositories/services/controllers/routes đều nằm chung 1 thư mục → khó quản lý, dễ conflict tên
- **Quyết định:** Tách each module thành folder riêng, mỗi folder có 4 tier: repositories/, services/, controllers/, routes/
- **Lý do:**
  - Dễ tìm code: vào `modules/filesync/` là thấy tất cả liên quan
  - Dễ xóa module: xóa 1 folder là xong, không sót file
  - Dễ refactor: mỗi module tự-contained, không ảnh hưởng module khác
  - Consistent với frontend: `frontend/src/modules/filesync/`
  - Scalable: thêm module mới chỉ cần tạo folder mới
- **Cấu trúc:**
  ```
  backend/src/
  ├── modules/
  │   ├── connection/
  │   │   ├── repositories/
  │   │   ├── services/
  │   │   ├── controllers/
  │   │   └── routes/
  │   ├── backup/
  │   │   ├── repositories/
  │   │   ├── services/
  │   │   ├── controllers/
  │   │   └── routes/
  │   ├── filesync/
  │   │   ├── repositories/
  │   │   ├── services/
  │   │   ├── controllers/
  │   │   ├── routes/
  │   │   └── connectors/    ← SFTP/FTP/S3 connectors
  │   └── ssh/
  │       ├── repositories/
  │       ├── services/
  │       ├── controllers/
  │       └── routes/
  ├── database/
  │   ├── config.ts
  │   └── models/            ← Sequelize models (giữ nguyên)
  ├── types/                 ← Shared types
  └── validators/            ← Shared validators (nếu có)
  ```
- **Migration:** Tạo module mới (filesync) theo cấu trúc mới, các module cũ giữ nguyên (không refactor để tránh break)
- **Update 2026-08-24:** Đã move tất cả files vào modules, fix import paths
- **Files liên quan:**
  - `backend/src/modules/auth/` - Auth module (controllers, services, repositories, routes, types, validators)
  - `backend/src/modules/connection/` - Connection module (controllers, services, repositories, routes, types, validators)
  - `backend/src/modules/backup/` - Backup module (controllers, services, repositories, routes, types, validators)
  - `backend/src/modules/restore/` - Restore module (controllers, services, repositories, routes, types, validators)
  - `backend/src/modules/file/` - File module (controllers, services, routes, types, validators)
  - `backend/src/modules/dashboard/` - Dashboard module (controllers, services, routes, types)
  - `backend/src/modules/email/` - Email module (controllers, services, routes, types, validators)
  - `backend/src/modules/alert/` - Alert module (controllers, services, routes)
  - `backend/src/modules/ssh/` - SSH module (controllers, services, routes, types, validators)
  - `backend/src/modules/filesync/` - FileSync module (full structure)

---

## [FileSync Module: Naming Convention - filesync_ prefix]

- **Bối cảnh:** Cần đặt tên consistent cho tables, files, APIs của module FileSync
- **Quyết định:** Dùng prefix `filesync_` cho tất cả tables và `filesync-` cho filenames
- **Lý do:**
  - **Tables:** `filesync_sources`, `filesync_destinations`, `filesync_rules`, `filesync_schedules`, `filesync_jobs`, `filesync_job_files`
  - **Models:** `FileSyncSource`, `FileSyncDestination`, `FileSyncRule`, `FileSyncSchedule`, `FileSyncJob`, `FileSyncJobFile`
  - **Files:** `filesync-source.repository.ts`, `filesync-source.service.ts`, etc.
  - **APIs:** `/api/filesync/sources`, `/api/filesync/destinations`, etc.
  - Tránh conflict với các module khác (backup, ssh, etc.)
  - Dễ tìm kiếm, dễ grep
  - Consistent với pattern: `ssh_servers`, `backup_schedules`, etc.
- **File liên quan:**
  - `plan/10-filesync-module-plan.md` - Database schema

---

## [FileSync Module: 4-Tier Architecture (Repository-Service-Controller-Router)]

- **Bối cảnh:** Cần xây dựng module FileSync (đồng bộ file tự động) với cấu trúc code rõ ràng, dễ maintain và test
- **Quyết định:** Sử dụng 4-tier architecture: Repository → Service → Controller → Router
- **Lý do:**
  - **Repository:** Tách biệt database operations (Sequelize queries) khỏi business logic
  - **Service:** Chứa business logic, validation, encryption - có thể reuse từ nhiều controllers
  - **Controller:** Xử lý HTTP requests/response, chỉ gọi service - thin controller
  - **Router:** Định nghĩa API endpoints, middleware, validation
  - Consistent với pattern hiện có: `connection.repository.ts` → `connection.service.ts` → `connection.controller.ts` → `connection.routes.ts`
  - Dễ test: mock repository để test service, mock service để test controller
  - Dễ maintain: mỗi tier có responsibility riêng, không lẫn lộn
- **File structure:**
  ```
  repositories/
    filesync-source.repository.ts
    filesync-destination.repository.ts
    filesync-rule.repository.ts
    filesync-schedule.repository.ts
    filesync-job.repository.ts
    filesync-job-file.repository.ts
  services/
    filesync-source.service.ts
    filesync-destination.service.ts
    filesync-rule.service.ts
    filesync-schedule.service.ts
    filesync-job.service.ts
  controllers/
    filesync-source.controller.ts
    filesync-destination.controller.ts
    filesync-rule.controller.ts
    filesync-schedule.controller.ts
    filesync-job.controller.ts
  routes/
    filesync-source.routes.ts
    filesync-destination.routes.ts
    filesync-rule.routes.ts
    filesync-schedule.routes.ts
    filesync-job.routes.ts
  ```
- **File liên quan:**
  - `process/10-filesync-module-process.md` - Tiến trình triển khai
  - `plan/10-filesync-module-plan.md` - Kế hoạch chi tiết

---

## [2FA: Temp Token for Login Flow]

- **Bối cảnh:** Khi login với 2FA, cần liên kết login request với 2FA verification
- **Quyết định:** Dùng temp token (JWT) có thời hạn 5 phút, purpose: '2fa'
- **Lý do:**
  - Temp token liên kết username/password với 2FA verification
  - Hạn chế 5 phút để tránh attack
  - JWT claims: `{ userId, purpose: '2fa' }`
  - Không lưu temp token trong DB (stateless)
- **Flow:**
  1. Login với password → Backend trả `{ requires2fa: true, tempToken }`
  2. Frontend hiển thị form nhập TOTP
  3. Verify TOTP với tempToken → Return actual tokens
- **File liên quan:**
  - `backend/src/services/auth.service.ts` - Login flow
  - `backend/src/services/token.service.ts` - JWT generation

---

## [SSH Server Management: ssh2 + Docker qua SSH]

- **Bối cảnh:** Cần quản lý Docker containers trên remote Ubuntu servers từ web interface thay vì SSH thủ công vào terminal
- **Quyết định:**
  - Dùng `ssh2` library (Node.js SSH client) kết nối tới server
  - Chạy docker commands qua SSH tunnel (KHÔNG dùng Docker library/socket)
  - Hỗ trợ cả password và private key authentication
  - SSH connections cache trong memory, auto-disconnect sau 5 phút idle
  - Realtime logs dùng Server-Sent Events (SSE)
  - Credentials encrypt AES-256-GCM trước khi lưu DB (reuse encryption.service.ts)
- **Lý do:**
  - `ssh2` là standard library cho SSH trong Node.js, ổn định, phổ biến
  - Docker qua SSH: đơn giản, không cần Docker socket access hay Docker library
  - Cache connections: tránh reconnect liên tục, tiết kiệm resource
  - SSE đơn giản hơn WebSocket, đủ dùng cho log streaming
  - Reuse encryption pattern có sẵn, consistent với cách lưu SMTP password
- **API Endpoints:**
  - `POST/GET/PUT/DELETE /api/ssh/servers` - Server CRUD
  - `POST /api/ssh/servers/test` - Test connection trước khi lưu
  - `GET /api/ssh/servers/:id/containers` - List containers
  - `POST .../containers/:cid/start|stop|restart` - Quản lý containers
  - `GET .../containers/:cid/logs` - Fetch logs
  - `GET .../containers/:cid/logs/stream` - SSE stream logs
  - `POST .../filesystem/mkdir|chmod` - Quản lý volumes
- **File liên quan:**
  - `backend/src/database/models/SshServer.ts` - Model
  - `backend/src/services/ssh.service.ts` - Core service (SSH + Docker)
  - `backend/src/controllers/ssh.controller.ts` - Controller
  - `backend/src/routes/ssh.routes.ts` - Routes
  - `backend/src/types/ssh.types.ts` - Types
  - `backend/src/validators/ssh.validator.ts` - Validation
  - `frontend/src/modules/servers/` - Frontend module
  - `frontend/src/services/sshApi.ts` - Frontend API service

---

## [Frontend: React Query for Server State Management]

- **Bối cảnh:** Dashboard page dùng useState/useEffect với Promise.all → phải đợi tất cả 5 API xong mới render, loading chung cho cả trang
- **Quyết định:** Sử dụng `@tanstack/react-query` (React Query) để quản lý server state, caching, và loading independent per section
- **Lý do:**
  - **Independent loading**: Mỗi section (overview, activity, storage...) load riêng, có skeleton loading riêng
  - **Caching**: Stale time 30s, GC time 5 phút - tránh gọi API lại nếu data còn fresh
  - **Better UX**: User thấy data xuất hiện dần dần thay vì đợi loading chung
  - **Automatic refetch**: Có thể refetch on window focus
  - **Centralized state**: QueryClient thống nhất quản lý tất cả server state
  - **Dễ maintain**: Custom hooks tách logic API ra khỏi component
- **Implementation:**
  - Cài đặt `@tanstack/react-query`
  - Tạo QueryClientProvider wrapper tại `frontend/src/shared/providers/QueryClientProvider.tsx`
  - Tạo custom hooks tại `frontend/src/modules/dashboard/hooks/useDashboard.ts`:
    - `useDashboardOverview()` - Query overview data
    - `useRecentActivity(limit)` - Query recent activities
    - `useStorageByConnection()` - Query storage by DB
    - `useStorageByTime(days)` - Query storage over time
    - `useHealthSummary()` - Query health status
  - Mỗi section trong DashboardPage có skeleton loading riêng
- **File liên quan:**
  - `frontend/src/shared/providers/QueryClientProvider.tsx` - QueryClient wrapper
  - `frontend/src/modules/dashboard/hooks/useDashboard.ts` - Custom hooks
  - `frontend/src/App.tsx` - Wrap with QueryClientProvider
  - `frontend/src/modules/dashboard/pages/DashboardPage.tsx` - Refactored Dashboard

---

## [Frontend: Gộp Backups + FileSync vào 1 trang]

- **Bối cảnh:** Backups và FileSync là 2 module liên quan đến bảo vệ dữ liệu, nhưng nằm riêng biệt khiến user phải chuyển trang
- **Quyết định:** Gộp BackupsListPage + FileSyncPage thành `BackupsSyncPage` với 3 tabs chính
- **Lý do:**
  - Giảm số trang trong sidebar (9 → 8)
  - User thấy tất cả data protection tools ở 1 nơi
  - Tab "Lịch chạy" có thể hiển thị cả backup schedules + sync schedules
  - FileSync vẫn giữ sub-tabs (destinations, sources, jobs) bên trong tab "Đồng bộ"
- **Cấu trúc mới:**
  ```
  /backups → BackupsSyncPage
  ├── Tab 1: "Sao lưu"     → BackupQuickTab + BackupsTable
  ├── Tab 2: "Đồng bộ file" → DestinationsTab / SourcesTab / JobsTab (sub-tabs)
  └── Tab 3: "Lịch chạy"   → ScheduleTab (backup schedules)
  ```
- **Routing:**
  - `/backups` → BackupsSyncPage (merged)
  - `/filesync` → redirect → `/backups`
  - `/backups/:id` → BackupDetailPage (giữ nguyên)
  - `/restore` → RestorePage (giữ nguyên)
- **Files:**
  - `frontend/src/modules/backups/pages/BackupsSyncPage.tsx` - NEW merged page
  - `frontend/src/App.tsx` - Updated routes
  - `frontend/src/shared/components/DashboardLayout.tsx` - Updated sidebar (bỏ /filesync)

---

## [Frontend: Module Component Split Pattern]

- **Bối cảnh:** Các page components quá lớn (300-500+ dòng), khó maintain, khó test, lẫn lộn logic
- **Quyết định:** Mỗi module frontend có cấu trúc thư mục chuẩn:
  ```
  modules/<module>/
  ├── constants.ts          ← Enums, maps, config
  ├── hooks/                ← React Query hooks (useXxx)
  │   └── useXxx.ts
  ├── components/           ← UI components (tách từ page)
  │   ├── XxxCard.tsx
  │   ├── XxxForm.tsx
  │   └── XxxSkeleton.tsx
  └── pages/                ← Page components (gọn, chỉ compose)
      └── XxxPage.tsx
  ```
- **Lý do:**
  - **Page gọn**: Page chỉ compose components + hooks, không viết logic
  - **Component đơn giản**: Mỗi component 1 responsibility, dễ test
  - **Constants tách riêng**: Dễ tìm, dễ sửa, không hardcoded trong components
  - **Hooks tái sử dụng**: Dùng được ở nhiều components
  - **Consistent**: Tất cả modules theo pattern giống nhau
- **Examples đã áp dụng:**
  - Dashboard: constants.ts + hooks/useDashboard.ts + 7 components + page (~70 dòng)
  - Connections: constants.ts + hooks/useConnections.ts + 8 components + 2 pages (~100 dòng)
  - Backups: constants.ts + hooks/useBackups.ts + 9 components + 2 pages (~110 dòng)
  - Files: constants.ts + hooks/useFiles.ts + 9 components + 2 pages (~140 dòng)
  - Restore: constants.ts + hooks/useRestores.ts + 7 components + 2 pages (~80 dòng)
  - Servers: constants.ts + hooks/useServers.ts + 10 components + 2 pages (~80/250 dòng)
  - Settings: hooks/useSettings.ts + 6 components + page (~70 dòng, từ 1040 dòng)
  - Logs: hooks/useAlerts.ts + 2 components + page (~90 dòng, từ 180 dòng)
  - FileSync: hooks/useFileSync.ts + 2 components refactor (Sources/Destinations tabs)
- **File liên quan:**
  - `frontend/src/modules/dashboard/` - Dashboard module
  - `frontend/src/modules/connections/` - Connections module
  - `frontend/src/modules/backups/` - Backups module
  - `frontend/src/modules/files/` - Files module
  - `frontend/src/modules/restore/` - Restore module
  - `frontend/src/modules/servers/` - Servers module
  - `frontend/src/modules/settings/` - Settings module
  - `frontend/src/modules/logs/` - Logs module
  - `frontend/src/modules/filesync/` - FileSync module

---


## [Security: Chạy lệnh dump/restore không qua shell]

- **Bối cảnh:** Rà soát 2026-10-19 phát hiện `spawn(..., { shell: true })` + nối chuỗi `host/username/password/databaseName/uri` vào lệnh → người dùng tạo connection với `databaseName = "x; <lệnh>"` chạy được lệnh tuỳ ý trên server backend.
- **Quyết định:**
  - Bỏ `shell: true` ở mọi `spawn`; thay `execSync("tar ...")` bằng `execFileSync("tar", [...])`.
  - `buildDumpCommand` / `buildRestoreCommand` trả `{ command, args, env }`: mỗi cờ/giá trị là 1 phần tử argv; mật khẩu qua env (`PGPASSWORD`, `MYSQL_PWD`, `SQLCMDPASSWORD`). MongoDB vẫn dùng `--password=` (1 argv, không qua shell).
  - `utils/command-safety.ts`: `assertSafeArg` (chặn giá trị bắt đầu bằng `-` hoặc có ký tự điều khiển — tránh bị hiểu là option), `safeFileComponent` (tên file/S3 key), escape identifier/chuỗi T-SQL, `maskArgs` khi ghi log.
  - Joi validator connection/restore chặn `host/username/databaseName/targetDatabaseName` bắt đầu bằng `-`.
- **Lý do:** Không có shell thì ký tự `; | $() \`` không còn ý nghĩa; mật khẩu không xuất hiện trong log/`ps`.
- **Lưu ý tương thích:** Tên DB có ký tự ngoài `[A-Za-z0-9_.-]` sẽ được thay bằng `_` trong tên file/S3 key của các bản backup mới.
- **File liên quan:** `backend/src/utils/{command-safety,dump-command,restore-command}.ts`, `backend/src/modules/backup/services/{backup,scheduler}.service.ts`, `backend/src/modules/restore/services/restore.service.ts`

---

## [Security: Viewer chỉ đọc — requireWriteAccess]

- **Bối cảnh:** `role.middleware.ts` có `requireAdmin` nhưng không route nào dùng → `viewer` xoá, restore, chạy lệnh SSH được.
- **Quyết định:**
  - Thêm `roleMiddleware.requireWriteAccess`: GET/HEAD/OPTIONS cho mọi role, POST/PUT/PATCH/DELETE yêu cầu `admin`.
  - Gắn ở cấp router (ngay sau `requireAuth`) cho: connections, backups, schedules, files, retention, restores, settings (email), filesync/*.
  - Router SSH dùng `requireAdmin` cho toàn bộ (kể cả GET vì list thư mục / log container chạy lệnh trên server).
  - Không áp dụng cho auth, 2FA, alerts (thao tác trên dữ liệu của chính user).
- **Lý do:** Chặn ở cấp router đơn giản, khó quên khi thêm endpoint mới hơn gắn từng route.
- **Còn lại:** Frontend cần ẩn/disable nút ghi/xoá với viewer và hiển thị thông báo khi 403.
- **File liên quan:** `backend/src/middlewares/role.middleware.ts`, `backend/src/modules/*/routes/*.routes.ts`

---

## [Security: Tách xác thực access token và temp token 2FA]

- **Bối cảnh:** Temp token 2FA ký cùng `JWT_SECRET`, chỉ khác claim `purpose: "2fa"`, nhưng `requireAuth` không kiểm tra `purpose` → biết mật khẩu là dùng temp token gọi được toàn bộ API, bỏ qua TOTP.
- **Quyết định:** `TokenService.verifyAccessToken` từ chối token có `purpose`; thêm `TokenService.verifyTempToken` chỉ nhận `purpose === "2fa"`, dùng trong `authService.verifyTwoFactor`. Temp token hết hạn trả thông báo rõ ràng.
- **Lý do:** Mỗi loại token chỉ dùng đúng mục đích; token đặc biệt sau này (reset password, stream ticket...) chỉ cần đặt `purpose` là tự bị chặn ở `requireAuth`.
- **File liên quan:** `backend/src/modules/auth/services/token.service.ts`, `backend/src/modules/auth/services/auth.service.ts`

---


## Giao diện: bảng màu B "Graphite + xanh dương" và token bằng biến CSS (2026-10-19)

**Bối cảnh:** Giao diện dùng token M3 "Obsidian" nhưng có ~425 chỗ màu cứng (`#ef4444`, `green-500`…), nền `body` khác token, nút chính xanh nhạt chữ tối khó phân biệt với link; bộ component dùng chung có sẵn nhưng không ai dùng. Người dùng so sánh 3 phương án (giữ màu cũ / graphite + xanh dương / giao diện sáng) và chọn B.

**Quyết định:**
- Màu khai báo bằng biến CSS `--c-*` (dạng `R G B`) trong `src/index.css`; Tailwind trỏ tới biến. Giữ tên token M3, thêm `success`, `warning`, `info` (+ `-container`).
- Nút chính dùng `primary-container` (#2f6fef, chữ trắng); `primary` (#6ea0ff) là màu chữ/icon/link.
- Thang bo góc mới: sm 4 · DEFAULT/md 6 · lg 8 · xl 12 · full 9999.
- Bộ component dùng chung mới trong `shared/` (Button, Field, Modal, ConfirmProvider/useConfirm, ToastProvider/useToast, StatusBadge, DataTable, Tabs, Pagination, States…); không thêm thư viện UI.
- Xoá ~2.200 dòng code không được route tới (trang FileSync cũ, form/modal trùng).

**Lý do:** Một nguồn màu → đổi theme hoặc tinh chỉnh không phải sửa component; nút chính nổi rõ; component chung giảm 18 modal tự viết và 19 `confirm()`/`alert()`.

**File liên quan:** `frontend/src/index.css`, `frontend/tailwind.config.js`, `frontend/src/shared/**`, `DESIGN.md`.

---

## Giao diện: theme sáng mặc định, lazy-load trang, biểu đồ tự viết (2026-10-19)

**Bối cảnh:** Sau đợt làm lại theo phương án B (tối), người dùng không thích nền đen, thấy giao diện sơ sài (Tổng quan ít biểu đồ), mở trang thấy "chữ quay vòng" và cả trang chờ một API.
Nguyên nhân chữ quay vòng: spinner là icon font `progress_activity` — font chưa tải thì trình duyệt hiện chữ đó và xoay. Toàn trang chờ: mỗi trang tự bọc `ProtectedRoute` + layout, kiểm tra phiên hiện spinner toàn màn; Tổng quan chờ `overview` mới vẽ các khối khác.

**Quyết định:**
- Theme sáng (phương án C) là mặc định; theme tối giữ lại dưới `:root[data-theme='dark']`, chuyển bằng nút ở header (`useTheme`, `localStorage['infrahub-theme']`). Thêm token `surface-raised`, `scrim`, bóng `shadow-card / card-hover / pop`; bo góc tăng (md 8, lg 12, xl 16); logo gradient `.brand-mark`.
- Layout route `AppShell` thay `ProtectedRoute`: kiểm tra phiên, sidebar cố định, `Suspense` cho nội dung. Trang import bằng `React.lazy` (mỗi trang một chunk), tải trước khi rê menu và lúc trình duyệt rảnh. `LoginPage` để trong bundle chính.
- Spinner bằng CSS; font icon `display=block` + `html.icons-pending` ẩn icon tới khi font sẵn sàng.
- Tổng quan: endpoint mới `GET /api/dashboard/insights?days=7|14|30` (xu hướng theo ngày giờ VN, tỉ lệ thành công, thời gian TB, khôi phục, lịch sắp chạy, đồng bộ, dung lượng/sức chứa); mỗi khối dùng query và skeleton riêng.
- Biểu đồ SVG/HTML tự viết (`shared/components/Charts.tsx`) — không thêm recharts/chart.js.

**Lý do:** Nền sáng hợp công cụ nội bộ dùng ban ngày và đúng ý người dùng; vẫn giữ tối cho ai cần. Layout route + lazy giảm bundle đầu và bỏ hẳn màn chờ toàn trang. Biểu đồ cần ít loại (cột chồng, vòng, đường nhỏ) — tự viết ~250 dòng nhẹ hơn nhiều so với thư viện ~100 kB.

**File liên quan:** `frontend/index.html`, `frontend/src/index.css`, `frontend/tailwind.config.js`, `frontend/src/App.tsx`, `frontend/src/shared/components/{AppShell,DashboardLayout,Charts,StatStrip,States}.tsx`, `frontend/src/shared/hooks/{useTheme,useCountUp}.ts`, `frontend/src/modules/dashboard/**`, `backend/src/modules/dashboard/**`.

---

## FileSync: Google Drive bằng REST + fetch, OAuth qua popup và hỏi trạng thái (2026-10-19)

**Bối cảnh:** Cần kho Google Drive (nguồn + đích) cho FileSync. Người dùng chọn hỗ trợ cả service account lẫn tài khoản Google thường.

**Quyết định:**
- Không dùng thư viện `googleapis` (rất nặng); gọi REST Drive v3 bằng `fetch` của Node 20, ký JWT service account bằng `crypto.sign('RSA-SHA256')`.
- Đường dẫn kiểu `/a/b/file` được tra thành ID từng cấp (cache trong phiên); trùng tên → lấy mục tạo sớm nhất; ghi trùng tên → cập nhật nội dung file cũ (không tạo bản trùng).
- Upload resumable theo khối 8 MiB; mất kết nối → hỏi Google đã nhận tới byte nào rồi gửi tiếp. Drive coi như kho object (`isObjectStore`) — không dùng `.part`.
- Xoá (kể cả `delete_after_sync`) = chuyển vào thùng rác.
- OAuth: popup tới Google, callback ở backend cất refresh token (mã hoá) vào RAM theo nonce; form **hỏi trạng thái** thay vì nhận `postMessage`, vì trang Google đặt Cross-Origin-Opener-Policy làm mất `window.opener`. `state` là JWT `purpose: "google_oauth"` nên không dùng được làm access token.
- Service account bắt buộc Shared Drive (hoặc thư mục gốc) vì service account không có dung lượng riêng.

**Lý do:** Ít phụ thuộc, kiểm soát được thử lại / chép tiếp như các connector khác; luồng OAuth chạy được cả khi frontend và backend khác origin (dev) lẫn cùng origin (nginx).

**File liên quan:** `backend/src/modules/filesync/connectors/gdrive.connector.ts`, `backend/src/modules/filesync/services/filesync-google-auth.service.ts`, `backend/src/modules/filesync/routes/filesync-google.routes.ts`, `frontend/src/modules/filesync/components/GDriveFields.tsx`, `plan/11-filesync-gdrive-plan.md`.
