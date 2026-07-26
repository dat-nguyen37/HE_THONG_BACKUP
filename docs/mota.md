# ECOTEL WEB BACKUP MANAGER

**Tài liệu mô tả dự án (Project Requirements Document)**

---

## 1. Tổng quan dự án

Web Backup Manager là một ứng dụng web nội bộ giúp quản trị viên hệ thống kết nối, sao lưu (backup) và phục hồi (restore) nhiều loại cơ sở dữ liệu (CSDL) khác nhau một cách tập trung. Ứng dụng tự động dump dữ liệu, đẩy lên Amazon S3, theo dõi dung lượng, và cho phép quản lý toàn bộ vòng đời của các bản backup.

**Mục tiêu chính:**

- Tập trung hóa việc backup cho nhiều CSDL, nhiều môi trường (dev/staging/production) vào một nơi duy nhất.
- Giảm rủi ro mất dữ liệu do quên backup thủ công, thông qua lịch tự động (scheduled backup).
- Cho phép theo dõi dung lượng, kiểm soát chi phí lưu trữ trên S3.
- Hỗ trợ phục hồi dữ liệu nhanh chóng khi có sự cố, có xác nhận an toàn để tránh thao tác nhầm.

---

## 2. Đối tượng sử dụng

- **Quản trị viên hệ thống (System Admin)** — người thiết lập kết nối CSDL, lịch backup.
- **Lập trình viên / DevOps** — người cần restore dữ liệu khi test hoặc khi có sự cố.

Giai đoạn đầu, ứng dụng phục vụ nội bộ, không mở public, chỉ người có tài khoản được cấp quyền mới truy cập.

---

## 3. Phạm vi tính năng (Scope)

### 3.1. Quản lý kết nối cơ sở dữ liệu

- Thêm/sửa/xóa thông tin kết nối đến CSDL: PostgreSQL, MySQL, MongoDB.
- Thông tin kết nối (host, port, username, password, database name) được mã hóa (AES-256) trước khi lưu trữ.
- Kiểm tra kết nối (Test Connection) trước khi lưu.
- Hiển thị dung lượng hiện tại của từng CSDL đã kết nối.

### 3.2. Backup thủ công (Manual Backup)

- Chọn 1 CSDL đã kết nối → bấm "Backup ngay".
- Hệ thống thực hiện dump dữ liệu (pg_dump / mysqldump / mongodump tương ứng).
- Nén file dump (gzip) trước khi tải lên S3.
- Hiển thị tiến trình (progress) và trạng thái (thành công / thất bại / đang chạy).

### 3.3. Backup tự động theo lịch (Scheduled Backup)

- Thiết lập lịch backup theo chu kỳ: hằng ngày / hằng tuần / tùy chỉnh (cron expression).
- Tự động chạy nền (background job), không cần người dùng thao tác.
- Gửi thông báo (email hoặc trong ứng dụng) khi backup thất bại.
- Tùy chọn số lượng bản backup tối đa được giữ lại (retention policy) — tự xóa bản cũ nhất khi vượt giới hạn.

### 3.4. Quản lý file backup trên S3

- Danh sách toàn bộ file backup: tên file, CSDL nguồn, dung lượng, thời gian tạo, trạng thái.
- Tải file backup về máy.
- Xóa file backup (có xác nhận trước khi xóa).
- Thống kê tổng dung lượng đã sử dụng trên S3, theo từng CSDL / theo thời gian.

### 3.5. Phục hồi dữ liệu (Restore)

- Chọn 1 file backup → chọn CSDL đích → thực hiện restore.
- Bắt buộc xác nhận 2 bước (nhập lại tên CSDL đích để xác nhận) trước khi restore.
- Tự động tạo bản backup an toàn (safety snapshot) của CSDL đích ngay trước khi ghi đè, để có thể hoàn tác nếu restore sai.
- Hiển thị log chi tiết quá trình restore, báo lỗi rõ ràng nếu thất bại.

### 3.6. Giám sát & Dashboard

- Tổng quan: số CSDL đang quản lý, tổng dung lượng, số bản backup, dung lượng S3 đã dùng.
- Lịch sử backup / restore gần đây, kèm trạng thái.
- Cảnh báo nếu một CSDL chưa được backup quá X ngày.

---

## 4. Ngoài phạm vi (Out of scope — giai đoạn đầu)

- Hỗ trợ đa người dùng với phân quyền chi tiết (role-based access control) — để giai đoạn 2.
- Hỗ trợ nhà cung cấp lưu trữ khác ngoài Amazon S3 (VD: Google Cloud Storage, Azure Blob).
- Backup incremental (chỉ backup phần thay đổi) — giai đoạn đầu chỉ làm full backup.
- Hỗ trợ CSDL khác ngoài PostgreSQL, MySQL, MongoDB (VD: Redis, Elasticsearch).

---

## 5. Kiến trúc kỹ thuật đề xuất

### 5.1. Backend

- **Ngôn ngữ:** Node.js (Express hoặc NestJS).
- **Dump dữ liệu:** gọi CLI có sẵn qua `child_process` (pg_dump, mysqldump, mongodump).
- **Lưu trữ:** AWS SDK (`@aws-sdk/client-s3`) để upload/download/list/delete, dùng streaming để tránh tràn bộ nhớ với file lớn.
- **Lên lịch:** node-cron hoặc agenda.js (agenda.js phù hợp hơn nếu cần lưu job persistent vào MongoDB).
- **CSDL quản lý metadata** (kết nối, lịch sử backup): PostgreSQL hoặc MongoDB — lưu thông tin kết nối, lịch sử backup, cấu hình lịch.
- **Mã hóa credentials:** sử dụng thư viện crypto (AES-256-GCM), khóa mã hóa lưu trong biến môi trường (`.env`), không hardcode.

### 5.2. Frontend

- **Framework:** React hoặc Next.js.
- **Thư viện UI:** Tailwind CSS + component sẵn (shadcn/ui hoặc tương đương).
- **Biểu đồ dung lượng:** recharts hoặc chart.js.

### 5.3. Hạ tầng triển khai

- Đóng gói bằng Docker — đảm bảo môi trường có sẵn pg_dump, mysqldump, mongodump.
- Biến môi trường quản lý qua `.env` (không commit vào git).

---

## 6. Rủi ro và biện pháp giảm thiểu

| Rủi ro                                     | Mức độ     | Biện pháp giảm thiểu                                                                         |
| ------------------------------------------ | ---------- | -------------------------------------------------------------------------------------------- |
| Restore nhầm CSDL, ghi đè dữ liệu thật     | Cao        | Xác nhận 2 bước (nhập tên CSDL), tự động backup an toàn trước khi restore                    |
| Lộ thông tin đăng nhập CSDL                | Cao        | Mã hóa AES-256 khi lưu, không log ra console/log file                                        |
| File dump lớn làm tràn bộ nhớ server       | Trung bình | Dùng streaming khi upload/download, không load toàn bộ file vào RAM                          |
| Quá trình dump/restore bị crash giữa chừng | Trung bình | Dọn file rác tự động, đánh dấu trạng thái thất bại rõ ràng, không để backup "giả thành công" |
| Chi phí lưu trữ S3 tăng không kiểm soát    | Thấp       | Retention policy tự động xóa bản cũ, dashboard cảnh báo dung lượng                           |

---

## 7. Lộ trình triển khai đề xuất

### Giai đoạn 1 — Nền tảng cốt lõi

- Quản lý kết nối CSDL (thêm/sửa/xóa, mã hóa credential, test connection).
- Backup thủ công 1 CSDL → upload S3.

### Giai đoạn 2 — Quản lý file backup

- Danh sách file backup trên S3: xem, tải về, xóa.
- Dashboard thống kê dung lượng cơ bản.

### Giai đoạn 3 — Tự động hóa

- Lên lịch backup tự động (cron).
- Retention policy — tự xóa bản cũ.
- Thông báo khi backup thất bại.

### Giai đoạn 4 — Restore (rủi ro cao nhất, làm sau cùng)

- Restore thủ công có xác nhận 2 bước.
- Tự động backup an toàn trước khi restore.
- Log chi tiết quá trình restore.

---

## 8. Tiêu chí hoàn thành (Definition of Done)

- Kết nối và backup thành công với cả 3 loại CSDL: PostgreSQL, MySQL, MongoDB.
- File backup upload/download được với dung lượng thử nghiệm tối thiểu 1GB không lỗi.
- Restore thử nghiệm cho ra dữ liệu giống hệt bản gốc (kiểm tra bằng checksum hoặc so sánh số bản ghi).
- Không có credential nào bị log ra console hoặc lưu dạng plain text.
- Lịch tự động chạy đúng thời gian đã cấu hình, có retry khi thất bại.
