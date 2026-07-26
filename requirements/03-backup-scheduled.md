# Module 03: Backup tự động theo lịch (Scheduled Backup)

## 1. Mục tiêu, phạm vi

### Mục tiêu
- Cho phép thiết lập lịch backup tự động cho các CSDL đã kết nối.
- Tự động chạy backup nền (background) mà không cần người dùng thao tác.
- Quản lý retention policy (giữ lại số lượng bản backup tối đa).
- Thông báo khi backup thất bại.

### Phạm vi
- **Trong phạm vi:**
  - Thiết lập lịch backup theo chu kỳ: hằng ngày / hằng tuần / tùy chỉnh (cron expression).
  - Chạy backup tự động nền (background job).
  - Retention policy: tự động xóa bản backup cũ nhất khi vượt giới hạn.
  - Thông báo khi backup thất bại (email hoặc in-app).

- **Ngoài phạm vi:**
  - Backup incremental (chỉ backup phần thay đổi).
  - Backup đồng thời nhiều CSDL cùng lúc (queue backup tuần tự).

---

## 2. Danh sách Feature + User Story

### Feature 3.1: Tạo lịch backup mới

| ID | User Story |
|----|------------|
| US-3.1.1 | Với vai trò System Admin, tôi muốn tạo lịch backup tự động cho CSDL đã kết nối để không cần backup thủ công mỗi ngày. |
| US-3.1.2 | WithEvents vai trò System Admin, tôi muốn chọn chu kỳ backup: hằng ngày, hằng weekly, hoặc tùy chỉnh bằng cron expression. |
| US-3.1.3 | Với vai trò System Admin, tôi muốn chọn thời điểm chạy backup (ví dụ: 2 giờ sáng hàng ngày) để không ảnh hưởng đến hiệu năng hệ thống. |

### Feature 3.2: Quản lý lịch backup

| ID | User Story |
|----|------------|
| US-3.2.1 | Với vai trò System Admin, tôi muốn xem danh sách tất cả lịch backup đang hoạt động. |
| US-3.2.2 | Với vai trò System Admin, tôi muốn sửa lịch backup (thay đổi chu kỳ, thời gian chạy). |
| US-3.2.3 | Với vai trò System Admin, tôi muốn tắt/bật lịch backup mà không cần xóa lịch. |
| US-3.2.4 | Với vai trò System Admin, tôi muốn xóa lịch backup không còn cần thiết. |

### Feature 3.3: Chạy backup tự động nền

| ID | User Story |
|----|------------|
| US-3.3.1 | Với vai trò System Admin, tôi muốn hệ thống tự động chạy backup đúng thời gian đã cấu hình mà không cần tôi thao tác. |
| US-3.3.2 | Với vai trò System Admin, tôi muốn backup chạy nền (background) để không ảnh hưởng đến trải nghiệm sử dụng hệ thống. |

### Feature 3.4: Retention policy (Quản lý số lượng bản backup)

| ID | User Story |
|----|------------|
| US-3.4.1 | Với vai trò System Admin, tôi muốn thiết lập số lượng bản backup tối đa được giữ lại cho mỗi CSDL (ví dụ: 7 bản). |
| US-3.4.2 | Với vai trò System Admin, tôi muốn hệ thống tự động xóa bản backup cũ nhất khi số lượng vượt quá giới hạn để tiết kiệm dung lượng S3. |

### Feature 3.5: Thông báo khi backup thất bại

| ID | User Story |
|----|------------|
| US-3.5.1 | Với vai trò System Admin, tôi muốn nhận thông báo qua email khi backup tự động thất bại để kịp thời xử lý. |
| US-3.5.2 | Với vai trò System Admin, tôi muốn thấy thông báo lỗi chi tiết trong email để biết nguyên nhân thất bại. |

### Feature 3.6: Xem lịch sử backup tự động

| ID | User Story |
|----|------------|
| US-3.6.1 | Với vai trò System Admin, tôi muốn xem lịch sử các lần backup tự động đã chạy (thành công và thất bại). |
| US-3.6.2 | Với vai trò System Admin, tôi muốn thấy thông tin: CSDL, thời gian chạy, thời gian hoàn thành, trạng thái, dung lượng file. |

---

## 3. Acceptance Criteria

### AC-3.1: Tạo lịch backup mới
- [ ] Form tạo lịch backup hiển thị:
  - Dropdown chọn CSDL (chỉ hiển thị CSDL đã kết nối).
  - Dropdown chọn chu kỳ: "Hằng ngày", "Hằng tuần", "Tùy chỉnh".
  - Nếu chọn "Hằng ngày": hiển thị chọn giờ chạy (0-23).
  - Nếu chọn "Hằng weekly": hiển thị chọn ngày trong tuần (CN-T7) và giờ chạy.
  - Nếu chọn "Tùy chỉnh": hiển thị ô nhập cron expression.
  - Input số lượng bản backup tối đa (retention policy).
- [ ] Validate cron expression hợp lệ trước khi lưu.
- [ ] Hiển thị thời gian chạy tiếp theo (next run time) dựa trên cron expression.
- [ ] Khi lưu, lịch backup mới hiển thị trong danh sách và trạng thái "Hoạt động".

### AC-3.2: Quản lý lịch backup
- [ ] Danh sách lịch backup hiển thị: tên CSDL, chu kỳ, thời gian chạy tiếp theo, trạng thái (Hoạt động / Tắt), số bản backup hiện tại.
- [ ] Nút "Sửa" cho phép thay đổi chu kỳ và thời gian chạy.
- [ ] Nút "Tắt/Bật" cho phép tạm dừng hoặc kích hoạt lịch backup.
- [ ] Nút "Xóa" hiển thị xác nhận trước khi xóa: "Bạn có chắc chắn muốn xóa lịch backup này không?"
- [ ] Khi xóa lịch backup, các bản backup đã tạo vẫn được giữ nguyên (không bị xóa).

### AC-3.3: Chạy backup tự động nền
- [ ] Hệ thống sử dụng job scheduler (node-cron hoặc agenda.js) để chạy backup tự động.
- [ ] Backup chạy đúng thời gian đã cấu hình với độ chính xác ±1 phút.
- [ ] Backup chạy nền (background job), không block giao diện người dùng.
- [ ] Nếu backup đang chạy mà đến thời gian backup tiếp theo, hệ thống bỏ qua lần backup mới và ghi log.
- [ ] Nếu server restart, hệ thống tự động khôi phục các lịch backup đã lưu.

### AC-3.4: Retention policy
- [ ] Khi số lượng bản backup vượt quá giới hạn, hệ thống tự động xóa bản backup cũ nhất.
- [ ] Thông báo trong log khi xóa bản backup cũ: "Đã xóa bản backup [tên file] do vượt quá retention policy."
- [ ] Nếu không thể xóa file trên S3 (lỗi kết nối), ghi log lỗi nhưng không ảnh hưởng đến backup hiện tại.
- [ ] Số lượng bản backup hiện tại hiển thị trên giao diện quản lý lịch backup.

### AC-3.5: Thông báo khi backup thất bại
- [ ] Khi backup tự động thất bại, hệ thống gửi email thông báo đến địa chỉ email đã cấu hình.
- [ ] Email chứa: tên CSDL, thời gian chạy, thông báo lỗi chi tiết.
- [ ] Nếu gửi email thất bại, ghi log lỗi nhưng không ảnh hưởng đến hệ thống.
- [ ] Hiển thị thông báo in-app cho người dùng khi đăng nhập vào hệ thống.

### AC-3.6: Lịch sử backup tự động
- [ ] Danh sách hiển thị: tên CSDL, loại CSDL, thời gian bắt đầu, thời gian hoàn thành, trạng thái, dung lượng file.
- [ ] Sắp xếp theo thời gian mới nhất trước.
- [ ] Hỗ trợ lọc theo trạng thái (Thành công / Thất bại / Đang chạy).
- [ ] Hỗ trợ lọc theo CSDL.
- [ ] Hỗ trợ phân trang nếu danh sách dài.

---

## 4. Ràng buộc kỹ thuật / Phi chức năng

### Ràng buộc kỹ thuật
- **Job Scheduler:** Sử dụng `agenda.js` (lưu job persistent vào MongoDB) hoặc `node-cron`.
- **Background Jobs:** Sử dụng worker threads hoặc process riêng để không block main thread.
- **Email:** Sử dụng thư viện `nodemailer` hoặc Emaloo v1.0.0 để gửi email thông báo.
- **Lưu trữ:** Lưu lịch backup và lịch sử backup vào database (PostgreSQL hoặc MongoDB).

### Ràng buộc phi chức năng
- **Hiệu năng:**
  - Backup chạy nền không ảnh hưởng đến hiệu năng hệ thống chính.
  - Hỗ trợ hàng trăm lịch backup chạy đồng thời (nếu cần).

- **Độ tin cậy:**
  - Nếu server restart, hệ thống tự động khôi phục các lịch backup.
  - Retry tự động khi backup thất bại (tối đa 3 lần).

- **Bảo mật:**
  - Không lưu credentials trong job queue.
  - Khóa mã hóa được lấy từ biến môi trường.

---

## 5. Edge Cases

| ID | Edge case | Xử lý kỳ vọng |
|----|-----------|----------------|
| EC-3.1 | Server restart khi có backup đang chạy | Đánh dấu backup là "Thất bại", ghi log, chạy backup mới theo lịch. |
| EC-3.2 | Backup chạy quá thời gian (timeout) | Thiết lập timeout mặc định (ví dụ: 2 giờ), nếu vượt quá thì đánh dấu "Thất bại". |
| EC-3.3 | Nhiều lịch backup cùng chạy vào cùng thời điểm | Queue backup tuần tự, không chạy đồng thời nhiều backup cùng lúc. |
| EC-3.4 | Cron expression không hợp lệ | Validate khi tạo/sửa lịch, hiển thị lỗi: "Cron expression không hợp lệ." |
| EC-3.5 | Không thể kết nối đến CSDL khi backup tự động chạy | Ghi log lỗi, gửi email thông báo, thử lại sau 5 phút. |
| EC-3.6 | Upload S3 thất bại khi backup tự động | Ghi log lỗi, gửi email thông báo, thử lại sau 5 phút. |
| EC-3.7 | Retention policy không thể xóa file trên S3 | Ghi log lỗi, giữ nguyên file, không ảnh hưởng đến backup hiện tại. |
| EC-3.8 | Email gửi thông báo thất bại | Ghi log lỗi, hiển thị thông báo in-app khi người dùng đăng nhập. |
| EC-3.9 | Lịch backup bị xóa trong khi backup đang chạy | Cho phép backup đang chạy hoàn thành, nhưng không chạy backup mới. |
| EC-3.10 | CSDL bị xóa nhưng lịch backup vẫn còn | Tự động vô hiệu hóa lịch backup, gửi thông báo cho người dùng. |
