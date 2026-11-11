# Roadmap: Hỗ trợ Đa Công Ty (Multi-Company) & Phân Quyền Dashboard

Tài liệu theo dõi lộ trình nâng cấp hệ thống sao lưu & đồng bộ sang mô hình **đa công ty (Multi-Company)**:
- **Admin hệ thống**: quản lý danh mục công ty, quản lý tài khoản theo công ty, xem & lọc toàn bộ dữ liệu theo từng công ty, và xem **Dashboard Admin** (có thống kê chi tiết theo các công ty).
- **User thuộc công ty**: chỉ xem và thao tác dữ liệu thuộc **công ty của mình**, không xem được dữ liệu của công ty khác, và xem **Dashboard Công ty** tách biệt.

> Quy ước check tiến độ: `[ ]` Chưa làm · `[-]` Đang làm · `[x]` Đã xong & kiểm tra

---

## Giai đoạn 1: Thiết kế Dữ liệu & Migration (Database)

- [x] **1.1. Tạo bảng & Model `Company` (`companies`)**
  - Các trường gợi ý: `id (UUID)`, `code (mã công ty, unique)`, `name (tên công ty)`, `description`, `contactEmail`, `contactPhone`, `isActive`, `createdAt`, `updatedAt`.
  - Đăng ký model vào `backend/src/database/models/index.ts` và thiết lập quan hệ Sequelize (`hasMany` với `User`, `Connection`, `FileSyncSource`, `FileSyncJob`, `SshServer`, `Backup`, `BackupSchedule`, `Restore`, `Alert`, ...).
- [x] **1.2. Cập nhật bảng & Model `User` (`users`)**
  - Bổ sung cột `company_id` (nullable với `admin` hệ thống, bắt buộc với user thuộc công ty).
  - Rà soát & chuẩn hóa `role` (ví dụ: `admin` = quản trị toàn hệ thống; vai trò cấp công ty như `company_admin` / `company_user` / `viewer` — chốt rõ quyền ghi/chạy của user công ty).
- [x] **1.3. Bổ sung `companyId` (`company_id`) cho các bảng nghiệp vụ & đồng bộ dữ liệu cũ**
  - Kết nối CSDL (`connections`)
  - Đồng bộ file: kho lưu trữ (`filesync_sources`), công việc (`filesync_jobs`), lịch sử chạy (`filesync_runs`)
  - Sao lưu & Lịch chạy: (`backups`, `backup_schedules`, `retention_configs`)
  - Khôi phục: (`restores`)
  - Hạ tầng SSH: (`ssh_servers`)
  - Cảnh báo & Email: (`alerts`, `email_recipients`, `email_configs`, `notification_preferences`)
  - Migration / script backfill: tạo công ty mặc định (ví dụ `Default / Ecotel`) và gán cho toàn bộ dữ liệu hiện có để không mất hoặc lỗi dữ liệu cũ.

---

## Giai đoạn 2: Phân quyền, Scope Dữ liệu & Auth (Backend Core)

- [ ] **2.1. Cập nhật JWT Payload & Auth Flow (`auth.service.ts`, `token.service.ts`)**
  - Đưa `companyId`, `companyName`, `companyCode` (nếu có) vào thông tin trả về khi đăng nhập (`/auth/login`, `/auth/me`) và token payload.
  - Cập nhật `AuthContext` ở frontend để lưu thông tin công ty gắn với user đang đăng nhập.
- [ ] **2.2. Xây dựng Helper / Middleware phân tách phạm vi theo công ty (`tenant/company scope`)**
  - Nếu là `admin`: được xem toàn bộ hoặc lọc theo `companyId` truyền qua query/body.
  - Nếu là user công ty: ép `companyId = req.user.companyId` ở mọi truy vấn `GET` (list & detail) và mọi thao tác `POST/PUT/PATCH/DELETE` — **thay vì lọc theo `createdBy = userId` đơn thuần như hiện tại**, giúp nhiều tài khoản trong cùng 1 công ty dùng chung được tài nguyên của công ty đó, đồng thời chặn tuyệt đối truy cập chéo công ty (IDOR).
- [ ] **2.3. Chốt cơ chế quyền thao tác cho User công ty**
  - Cập nhật `RoleMiddleware` (`requireAdmin`, `requireWriteAccess`) và `useCanWrite` ở frontend: phân biệt quyền Admin hệ thống (quản lý công ty, quản lý user) với quyền thao tác sao lưu/kết nối của user công ty (ví dụ: user công ty có quyền tạo/chạy trong công ty mình hay chỉ xem nếu là `viewer`).

---

## Giai đoạn 3: Module Quản lý Danh mục Công ty & Tài khoản theo Công ty

### Backend API
- [ ] **3.1. API Danh mục Công ty (`/api/companies`) — Chỉ Admin**
  - CRUD công ty: danh sách (kèm tìm kiếm, lọc trạng thái, đếm số tài khoản / số kết nối / số job), xem chi tiết, tạo mới, cập nhật, bật/tắt trạng thái hoạt động, xóa (kèm kiểm tra ràng buộc dữ liệu con hoặc cảnh báo).
  - API nhẹ lấy danh sách công ty rút gọn (cho dropdown chọn/lọc công ty trên các form & bộ lọc của Admin).
- [ ] **3.2. API Quản lý Tài khoản theo Công ty (`/api/users`) — Chỉ Admin**
  - Danh sách tài khoản (lọc theo `companyId`, `role`, `status`, tìm kiếm theo username/email/họ tên).
  - Tạo tài khoản mới & gán vào công ty (hoặc tạo Admin hệ thống).
  - Cập nhật thông tin, đổi công ty, đổi vai trò (`role`), khóa/mở khóa tài khoản (`active` / `locked` / `inactive`), đặt lại mật khẩu.

### Frontend UI
- [ ] **3.3. Trang Danh mục Công ty (Sidebar nhóm Hệ thống — chỉ hiện với Admin)**
  - Bảng danh sách công ty, trạng thái, số tài khoản, số CSDL/công việc đồng bộ.
  - Modal thêm/sửa công ty, thao tác khóa/mở hoặc xóa công ty.
- [ ] **3.4. Trang / Tab Quản lý Tài khoản (chỉ hiện với Admin)**
  - Lọc danh sách tài khoản theo công ty, trạng thái, vai trò.
  - Modal tạo/sửa tài khoản có dropdown chọn **Công ty**, vai trò, trạng thái, reset mật khẩu.

---

## Giai đoạn 4: Gắn Công ty & Lọc theo Công ty ở Các Module Nghiệp vụ

### Backend (hỗ trợ lọc `companyId` + lưu `companyId` khi tạo/sửa + kiểm tra chéo công ty)
- [ ] **4.1. Kết nối CSDL (`connection` module)**
  - Tạo/sửa connection nhận `companyId` (admin chọn, user tự gán theo công ty của mình).
  - API danh sách hỗ trợ query `?companyId=...` và trả về `companyId`, `companyName` trong response.
- [ ] **4.2. Đồng bộ File (`filesync` module: `sources`, `jobs`, `runs`)**
  - Gắn `companyId` cho kho lưu trữ nguồn/đích (`FileSyncSource`) và công việc đồng bộ (`FileSyncJob`).
  - Kiểm tra đồng nhất công ty khi tạo Job (nguồn & đích phải cùng thuộc công ty được chọn hoặc theo quy tắc cho phép).
  - Lọc danh sách nguồn, công việc, lịch sử chạy theo `companyId`; trả về tên công ty.
- [ ] **4.3. Sao lưu, Lịch chạy & Kho lưu trữ (`backup`, `schedules`, `file`, `retention`)**
  - Gắn `companyId` cho `Backup`, `BackupSchedule`, `RetentionConfig` (kế thừa từ `Connection` / `FileSyncJob` hoặc chọn trực tiếp).
  - Scheduler (`scheduler.service.ts`) khi chạy tự động giữ nguyên `companyId` cho bản ghi `Backup` / `FileSyncRun` / `Alert` sinh ra.
  - Hỗ trợ lọc theo `companyId` ở danh sách Backup, Lịch chạy, Kho lưu trữ MinIO.
- [ ] **4.4. Khôi phục (`restore`), Máy chủ SSH (`ssh`), Cảnh báo (`alert`) & Email (`email`)**
  - Gắn & lọc theo `companyId` cho `Restore`, `SshServer`, `Alert`, `EmailRecipient` / cấu hình thông báo.
  - Kiểm tra `Restore`: chỉ cho khôi phục vào kết nối thuộc cùng công ty.

### Frontend (chọn công ty trong form + bộ lọc công ty + hiển thị nhãn công ty)
- [ ] **4.5. Component dùng chung chọn/lọc Công ty**
  - Tạo `CompanySelect` (dùng trong form thêm/sửa) và `CompanyFilter` (dùng trên thanh lọc danh sách — chỉ hiển thị cho `admin`).
  - Hiển thị badge/cột **Công ty** trong bảng/card khi đang ở chế độ `admin`.
- [ ] **4.6. Cập nhật giao diện các trang nghiệp vụ**
  - Trang **Kết nối CSDL** (`/connections`): chọn công ty khi tạo/sửa, lọc theo công ty.
  - Trang **Sao lưu & Đồng bộ** (`/backups`): chọn công ty cho Công việc đồng bộ, Kho nguồn/đích, Lịch chạy; bộ lọc theo công ty ở cả 3 tab (Sao lưu CSDL, Đồng bộ file, Lịch chạy).
  - Trang **Khôi phục** (`/restores`) & **Kho lưu trữ** (`/files`): lọc theo công ty, hiển thị tên công ty.
  - Trang **Máy chủ SSH** (`/servers`): chọn & lọc theo công ty.
  - Trang **Cảnh báo** (`/alerts`) & **Cài đặt Email/Thông báo** (`/settings`): lọc/gắn công ty tương ứng.

---

## Giai đoạn 5: Tách riêng Dashboard Admin & Dashboard Công ty

### Backend Dashboard API (`/api/dashboard`)
- [ ] **5.1. API Dashboard dành cho Admin**
  - Hỗ trợ filter tổng quan toàn hệ thống hoặc theo `?companyId=...`.
  - Thêm endpoint/trường thống kê **theo từng công ty** (ví dụ `companyBreakdown`): tên/mã công ty, số user, số kết nối CSDL (online/offline), số máy chủ SSH, số job đồng bộ, số lần sao lưu thành công/thất bại (24h / 7 ngày / 30 ngày), tổng dung lượng lưu trữ, số cảnh báo chưa đọc.
- [ ] **5.2. API Dashboard dành cho User Công ty**
  - Tự động scope toàn bộ số liệu (`overview`, `insights`, `recent-activity`, `storage-by-connection`, `health-summary`, `alerts`) theo đúng `req.user.companyId`.
  - Bổ sung thông tin tổng quan công ty hiện tại (tên công ty, mã công ty, số liệu đồng bộ file của công ty nếu cần) để hiển thị trên Dashboard công ty.

### Frontend Dashboard UI (`/dashboard`)
- [ ] **5.3. Xây dựng `AdminDashboardView` (chỉ hiển thị với `admin`)**
  - Thanh lọc nhanh **Tất cả công ty** hoặc **chọn 1 công ty cụ thể** ngay trên đầu Dashboard.
  - KPI tổng hợp toàn hệ thống (bổ sung số lượng công ty đang hoạt động).
  - Khối **Thống kê theo công ty**: bảng/thẻ so sánh số liệu giữa các công ty (kết nối, backup thành công/lỗi, dung lượng, cảnh báo) + bấm vào từng công ty để lọc/xem nhanh.
  - Các biểu đồ xu hướng, dung lượng, sức khỏe kết nối, hoạt động gần đây, lịch sắp chạy cập nhật theo phạm vi đang chọn.
- [ ] **5.4. Xây dựng `CompanyDashboardView` (hiển thị với user thuộc công ty)**
  - Tiêu đề/banner thể hiện rõ đang xem dữ liệu của **Công ty X**.
  - Bố cục tập trung riêng cho công ty: KPI kết nối/sao lưu/đồng bộ/cảnh báo của công ty, tình trạng kết nối & máy chủ thuộc công ty, biểu đồ xu hướng & dung lượng theo kết nối của công ty, lịch sắp chạy và hoạt động gần đây của công ty (ẩn hoàn toàn bộ lọc công ty và bảng số liệu đa công ty).

---

## Giai đoạn 6: Kiểm thử, Bảo mật & Hoàn thiện

- [ ] **6.1. Kiểm tra chéo quyền & cách ly dữ liệu (Tenant Isolation)**
  - Test user công ty A không thể xem/sửa/xóa/chạy tài nguyên (Connection, FileSync, Backup, Schedule, Restore, SSH, Alert) của công ty B qua cả UI lẫn gọi API trực tiếp.
  - Test user công ty không thể gọi các API quản trị (`/api/companies`, `/api/users`, thống kê công ty khác).
- [ ] **6.2. Kiểm tra tương thích dữ liệu cũ & Scheduler**
  - Chạy migration trên dữ liệu hiện có, đảm bảo các lịch chạy tự động (`BackupSchedule`) & tiến trình đồng bộ (`FileSyncJob`) vẫn chạy bình thường.
- [ ] **6.3. Kiểm tra TypeScript, Build & Smoke test toàn luồng**
  - `backend`: `npx tsc --noEmit` & test API chính.
  - `frontend`: `npx tsc -b` & kiểm tra hiển thị cả 2 giao diện tài khoản `admin` và tài khoản thuộc công ty.
