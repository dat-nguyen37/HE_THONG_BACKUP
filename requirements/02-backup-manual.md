# Module 02: Backup thủ công (Manual Backup)

## 1. Mục tiêu, phạm vi

### Mục tiêu
- Cho phép người dùng khởi tạo backup ngay lập tức cho bất kỳ CSDL nào đã kết nối.
- Thực hiện dump dữ liệu, nén file, và upload lên Amazon S3.
- Hiển thị tiến trình và trạng thái backup real-time.

### Phạm vi
- **Trong phạm vi:**
  - Backup thủ công cho 1 CSDL đã kết nối.
  - Gọi CLI dump (pg_dump / mysqldump / mongodump) tương ứng với loại CSDL.
  - Nén file dump bằng gzip trước khi upload S3.
  - Hiển thị progress bar và trạng thái (đang chạy / thành công / thất bại).

- **Ngoài phạm vi:**
  - Backup incremental (chỉ backup phần thay đổi) — giai đoạn đầu chỉ làm full backup.
  - Backup đồng thời nhiều CSDL (queue 1 backup tại 1 thời điểm).

---

## 2. Danh sách Feature + User Story

### Feature 2.1: Chọn CSDL để backup

| ID | User Story |
|----|------------|
| US-2.1.1 | Với vai trò System Admin, tôi muốn chọn 1 CSDL từ danh sách đã kết nối để thực hiện backup ngay. |
| US-2.1.2 | Với vai trò System Admin, tôi muốn thấy thông tin cơ bản của CSDL đã chọn (tên, loại, dung lượng hiện tại) trước khi xác nhận backup. |

### Feature 2.2: Thực hiện dump dữ liệu

| ID | User Story |
|----|------------|
| US-2.2.1 | Với vai trò System Admin, tôi muốn hệ thống tự động gọi công cụ dump phù hợp (pg_dump cho PostgreSQL, mysqldump cho MySQL, mongodump cho MongoDB) để tạo file backup. |
| US-2.2.2 | Với vai trò System Admin, tôi muốn hệ thống nén file dump bằng gzip để giảm dung lượng trước khi upload. |

### Feature 2.3: Upload file backup lên S3

| ID | User Story |
|----|------------|
| US-2.3.1 | Với vai trò System Admin, tôi muốn file backup được upload lên Amazon S3 sau khi dump hoàn tất để lưu trữ an toàn. |
| US-2.3.2 | Với vai trò System Admin, tôi muốn file backup có tên rõ ràng (bao gồm tên database, loại CSDL, timestamp) để dễ quản lý. |

### Feature 2.4: Hiển thị tiến trình backup

| ID | User Story |
|----|------------|
| US-2.4.1 | Với vai trò System Admin, tôi muốn thấy progress bar real-time trong quá trình backup (dump → nén → upload). |
| US-2.4.2 | Với vai trò System Admin, tôi muốn thấy thời gian ước tính còn lại để hoàn thành backup. |

### Feature 2.5: Hiển thị trạng thái backup

| ID | User Story |
|----|------------|
| US-2.5.1 | Với vai trò System Admin, tôi muốn thấy trạng thái rõ ràng của backup: "Đang chạy", "Thành công", "Thất bại". |
| US-2.5.2 | Với vai trò System Admin, tôi muốn thấy thông báo lỗi chi tiết khi backup thất bại để khắc phục vấn đề. |

### Feature 2.6: Xem lịch sử backup thủ công

| ID | User Story |
|----|------------|
| US-2.6.1 | Với vai trò System Admin, tôi muốn xem danh sách các backup thủ công đã thực hiện gần đây. |
| US-2.6.2 | Với vai trò System Admin, tôi muốn thấy thông tin: CSDL đã backup, thời gian, dung lượng file, trạng thái. |

---

## 3. Acceptance Criteria

### AC-2.1: Chọn CSDL để backup
- [ ] Dropdown hoặc danh sách hiển thị tất cả CSDL đã kết nối (tên database, loại CSDL, host).
- [ ] Khi chọn CSDL, hiển thị thông tin: tên database, loại CSDL, host, dung lượng hiện tại.
- [ ] Nút "Backup ngay" chỉ enabled khi đã chọn CSDL.
- [ ] Nếu không có CSDL nào được kết nối, hiển thị thông báo: "Chưa có CSDL nào được kết nối. Vui lòng thêm kết nối trước."

### AC-2.2: Thực hiện dump dữ liệu
- [ ] Hệ thống gọi đúng công cụ dump tương ứng:
  - PostgreSQL: `pg_dump`
  - MySQL: `mysqldump`
  - MongoDB: `mongodump`
- [ ] File dump được lưu tạm trên server trước khi upload.
- [ ] Sau khi upload thành công, file tạm được xóa tự động.
- [ ] Nếu quá trình dump thất bại, hiển thị lỗi cụ thể (ví dụ: "Không tìm thấy pg_dump trong PATH", "Sai thông tin đăng nhập").

### AC-2.3: Nén file dump
- [ ] File dump được nén bằng gzip trước khi upload.
- [ ] Hiển thị dung lượng trước và sau khi nén.
- [ ] Tỷ lệ nén hiển thị (ví dụ: "Nén từ 500MB xuống 120MB, tỷ lệ 76%").

### AC-2.4: Upload lên S3
- [ ] File backup được upload lên S3 bucket đã cấu hình.
- [ ] Đường dẫn file trên S3: `{bucket}/{database_type}/{database_name}/{timestamp}_{database_name}.dump.gz`
  - Ví dụ: `backups/postgresql/mydb/2025-01-15T10-30-00_mydb.dump.gz`
- [ ] Sử dụng AWS SDK streaming để upload, không load toàn bộ file vào RAM.
- [ ] Hiển thị tiến trình upload (phần trăm, tốc độ upload).

### AC-2.5: Hiển thị tiến trình
- [ ] Progress bar hiển thị rõ ràng trên giao diện.
- [ ] Các giai đoạn được hiển thị:
  1. "Đang dump dữ liệu..." (0-50%)
  2. "Đang nén file..." (50-70%)
  3. "Đang upload lên S3..." (70-100%)
- [ ] Hiển thị thời gian đã trôi qua và thời gian ước tính còn lại.
- [ ] Nút "Hủy" cho phép dừng quá trình backup (nếu có thể).

### AC-2.6: Trạng thái backup
- [ ] Hiển thị trạng thái rõ ràng với màu sắc:
  - Đang chạy: màu vàng với icon spinner.
  - Thành công: màu xanh lá với icon checkmark.
  - Thất bại: màu đỏ với icon X.
- [ ] Khi thành công: hiển thị dung lượng file, thời gian hoàn thành.
- [ ] Khi thất bại: hiển thị thông báo lỗi chi tiết (ví dụ: "Lỗi kết nối CSDL", "S3 upload failed: Access Denied").

### AC-2.7: Lịch sử backup thủ công
- [ ] Danh sách hiển thị: tên CSDL, loại CSDL, thời gian bắt đầu, thời gian hoàn thành, dung lượng file, trạng thái.
- [ ] Sắp xếp theo thời gian mới nhất trước.
- [ ] Hỗ trợ lọc theo trạng thái (Thành công / Thất bại / Đang chạy).
- [ ] Hỗ trợ phân trang nếu danh sách dài.

---

## 4. Ràng buộc kỹ thuật / Phi chức năng

### Ràng buộc kỹ thuật
- **Backend:** Node.js (Express hoặc NestJS).
- **Dump tools:** Sử dụng `child_process` để gọi CLI:
  - `pg_dump` cho PostgreSQL
  - `mysqldump` cho MySQL
  - `mongodump` cho MongoDB
- **Nén file:** Sử dụng thư viện `zlib` tích hợp của Node.js (gzip).
- **Upload S3:** AWS SDK `@aws-sdk/client-s3`, sử dụng streaming upload.
- **Lưu trữ tạm:** Lưu file dump tạm trong thư mục `/tmp/backups/` trên server.

### Ràng buộc phi chức năng
- **Hiệu năng:**
  - Không load toàn bộ file dump vào RAM (dùng streaming).
  - Hỗ trợ file backup dung lượng lớn (tối thiểu 1GB).
  - Thời gian backup phụ thuộc vào kích thước CSDL và tốc độ mạng.

- **Bảo mật:**
  - File dump tạm được xóa ngay sau khi upload thành công.
  - Không lưu credentials CSDL trong file dump.

- **Khả năng mở rộng:**
  - Hỗ trợ thêm loại CSDL mới mà không thay đổi kiến trúc (dùng pattern Strategy).

---

## 5. Edge Cases

| ID | Edge case | Xử lý kỳ vọng |
|----|-----------|----------------|
| EC-2.1 | CSDL quá lớn (>1GB), thời gian dump/upload lâu | Hiển thị progress bar chi tiết, cho phép hủy giữa chừng, cảnh báo thời gian ước tính. |
| EC-2.2 | Kết nối CSDL bị mất trong quá trình dump | Dừng quá trình dump, đánh dấu trạng thái "Thất bại", hiển thị lỗi: "Kết nối CSDL bị gián đoạn." |
| EC-2.3 | Upload S3 thất bại (hết dung lượng, sai credentials) | Giữ file dump tạm, hiển thị lỗi chi tiết, cho phép thử lại upload. |
| EC-2.4 | Server hết dung lượng ổ đĩa khi dump | Kiểm tra dung lượng trống trước khi dump, hiển thị cảnh báo nếu không đủ. |
| EC-2.5 | pg_dump / mysqldump / mongodump không cài trên server | Kiểm tra sự tồn tại của công cụ dump trước khi chạy, hiển thị lỗi: "Công cụ [tên] chưa được cài đặt trên server." |
| EC-2.6 | Backup bị hủy giữa chừng bởi người dùng | Dừng quá trình dump/upload, dọn dẹp file tạm, đánh dấu trạng thái "Đã hủy". |
| EC-2.7 | Backup trùng lặp (người dùng nhấn backup 2 lần liên tiếp) | Kiểm tra xem có backup đang chạy cho CSDL này không, nếu có thì hiển thị thông báo: "Backup đang chạy cho CSDL này. Vui lòng chờ hoàn thành." |
| EC-2.8 | File dump bị corrupt (dump thất bại nhưng không báo lỗi) | Kiểm tra kích thước file dump > 0, nếu bằng 0 thì đánh dấu thất bại: "File dump trống, có thể CSDL không có dữ liệu hoặc dump thất bại." |
