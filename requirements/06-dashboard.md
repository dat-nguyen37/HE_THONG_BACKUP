# Module 06: Giám sát & Dashboard

## 1. Mục tiêu, phạm vi

### Mục tiêu
- Cung cấp cái nhìn tổng quan về toàn bộ hệ thống backup.
- Giám sát trạng thái backup/restore gần đây.
- Cảnh báo khi có vấn đề (CSDL chưa backup quá X ngày, backup thất bại).
- Thống kê dung lượng lưu trữ trên S3.

### Phạm vi
- **Trong phạm vi:**
  - Dashboard tổng quan: số CSDL, tổng dung lượng, số bản backup, dung lượng S3.
  - Lịch sử backup/restore gần đây với trạng thái.
  - Cảnh báo khi CSDL chưa backup quá X ngày.
  - Biểu đồ dung lượng theo thời gian.

- **Ngoài phạm vi:**
  - Monitoring chi tiết hiệu năng hệ thống (CPU, RAM, Disk).
  - Alert qua SMS hoặc Slack (chỉ email và in-app).

---

## 2. Danh sách Feature + User Story

### Feature 6.1: Dashboard tổng quan

| ID | User Story |
|----|------------|
| US-6.1.1 | Với vai trò System Admin, tôi muốn thấy tổng quan về hệ thống ngay khi đăng nhập: số CSDL đang quản lý, tổng dung lượng backup, số bản backup, dung lượng S3 đã dùng. |
| US-6.1.2 | Với vai trò System Admin, tôi muốn thấy thông tin cập nhật real-time (hoặc gần real-time) trên dashboard. |

### Feature 6.2: Thống kê dung lượng S3

| ID | User Story |
|----|------------|
| US-6.2.1 | Với vai trò System Admin, tôi muốn xem tổng dung lượng đã sử dụng trên S3. |
| US-6.2.2 | Với vai trò System Admin, tôi muốn xem dung lượng theo từng CSDL để biết CSDL nào chiếm nhiều dung lượng nhất. |
| US-6.2.3 | Với vai trò System Admin, tôi muốn xem dung lượng theo thời gian (biểu đồ) để theo dõi xu hướng. |

### Feature 6.3: Lịch sử backup/restore gần đây

| ID | User Story |
|----|------------|
| US-6.3.1 | Với vai trò System Admin, tôi muốn xem danh sách backup/restore gần đây (10-20 hoạt động gần nhất) với trạng thái. |
| US-6.3.2 | Với vai trò System Admin, tôi muốn thấy thông tin: loại hoạt động (backup/restore), CSDL, thời gian, trạng thái (Thành công/Thất bại/Đang chạy). |
| US-6.3.3 | Với vai trò System Admin, tôi muốn nhấn vào hoạt động để xem chi tiết (log, lỗi nếu có). |

### Feature 6.4: Cảnh báo CSDL chưa backup

| ID | User Story |
|----|------------|
| US-6.4.1 | Với vai trò System Admin, tôi muốn nhận cảnh báo khi CSDL chưa được backup quá X ngày (X có thể cấu hình). |
| US-6.4.2 | Với vai trò System Admin, tôi muốn thấy danh sách CSDL chưa backup trên dashboard để kịp thời xử lý. |

### Feature 6.5: Cảnh báo backup thất bại

| ID | User Story |
|----|------------|
| US-6.5.1 | Với vai trò System Admin, tôi muốn nhận cảnh báo khi backup thất bại để kịp thời xử lý. |
| US-6.5.2 | Với vai trò System Admin, tôi muốn thấy thông báo lỗi chi tiết để biết nguyên nhân thất bại. |

### Feature 6.6: Biểu đồ dung lượng theo thời gian

| ID | User Story |
|----|------------|
| US-6.6.1 | Với vai trò System Admin, tôi muốn xem biểu đồ dung lượng backup theo thời gian (7 ngày, 30 ngày, 90 ngày gần nhất) để theo dõi xu hướng. |
| US-6.6.2 | Với vai trò System Admin, tôi muốn xem biểu đồ dung lượng theo từng CSDL để so sánh. |

### Feature 6.7: Cấu hình cảnh báo

| ID | User Story |
|----|------------|
| US-6.7.1 | Với vai trò System Admin, tôi muốn cấu hình số ngày tối đa mà CSDL chưa backup trước khi nhận cảnh báo. |
| US-6.7.2 | Với vai trò System Admin, tôi muốn bật/tắt email thông báo cho từng loại cảnh báo. |

---

## 3. Acceptance Criteria

### AC-6.1: Dashboard tổng quan
- [ ] Hiển thị các chỉ số chính:
  - Số CSDL đang quản lý
  - Tổng dung lượng backup
  - Số bản backup
  - Dung lượng S3 đã dùng
- [ ] Các chỉ số cập nhật khi có thay đổi (real-time hoặc polling mỗi 30 giây).
- [ ] Hiển thị icon hoặc màu sắc để dễ nhận biết:
  - CSDL: icon database
  - Dung lượng: icon ổ đĩa
  - Số bản backup: icon file
  - S3: icon cloud

### AC-6.2: Thống kê dung lượng S3
- [ ] Hiển thị tổng dung lượng đã sử dụng trên S3 (ví dụ: "15.5 GB").
- [ ] Hiển thị dung lượng theo từng CSDL (bảng: tên CSDL, dung lượng, số file).
- [ ] Hiển thị biểu đồ dung lượng theo thời gian (line chart):
  - Trục X: thời gian (ngày)
  - Trục Y: dung lượng (GB)
  - Hỗ trợ chọn khoảng thời gian: 7 ngày, 30 ngày, 90 ngày
- [ ] Biểu đồ có tooltip hiển thị chi tiết khi hover.

### AC-6.3: Lịch sử backup/restore gần đây
- [ ] Danh sách hiển thị 10-20 hoạt động gần nhất.
- [ ] Thông tin hiển thị: loại hoạt động (Backup/Restore), CSDL, thời gian, trạng thái.
- [ ] Màu sắc trạng thái:
  - Thành công: xanh lá
  - Thất bại: đỏ
  - Đang chạy: vàng với spinner
- [ ] Nhấn vào hoạt động để xem chi tiết (log, lỗi nếu có).
- [ ] Nút "Xem tất cả" để chuyển đến trang lịch sử đầy đủ.

### AC-6.4: Cảnh báo CSDL chưa backup
- [ ] Hiển thị danh sách CSDL chưa backup quá X ngày trên dashboard.
- [ ] Số ngày X có thể cấu hình (mặc định: 7 ngày).
- [ ] Cảnh báo hiển thị với icon cảnh báo màu vàng.
- [ ] Nhấn vào cảnh báo để chuyển đến trang quản lý backup cho CSDL đó.

### AC-6.5: Cảnh báo backup thất bại
- [ ] Hiển thị thông báo backup thất bại trên dashboard.
- [ ] Thông báo hiển thị: tên CSDL, thời gian thất bại, thông báo lỗi tóm tắt.
- [ ] Nhấn vào thông báo để xem chi tiết lỗi.
- [ ] Thông báo có thể đóng/bỏ qua.

### AC-6.6: Biểu đồ dung lượng theo thời gian
- [ ] Biểu đồ line chart hiển thị dung lượng backup theo thời gian.
- [ ] Hỗ trợ chọn khoảng thời gian: 7 ngày, 30 ngày, 90 ngày.
- [ ] Hiển thị dung lượng tổng và dung lượng theo từng CSDL (nhiều đường trên cùng biểu đồ).
- [ ] Tooltip hiển thị chi tiết khi hover: ngày, dung lượng cụ thể.
- [ ] Legend hiển thị tên từng CSDL.

### AC-6.7: Cấu hình cảnh báo
- [ ] Form cấu hình hiển thị:
  - Số ngày tối đa CSDL chưa backup trước khi cảnh báo (mặc định: 7).
  - Bật/tắt email thông báo cho backup thất bại.
  - Bật/tắt email thông báo cho CSDL chưa backup.
  - Bật/tắt in-app notification.
- [ ] Lưu cấu hình vào database.
- [ ] Áp dụng cấu hình ngay lập tức (không cần restart server).

---

## 4. Ràng buộc kỹ thuật / Phi chức năng

### Ràng buộc kỹ thuật
- **Frontend:** React hoặc Next.js với Tailwind CSS.
- **Biểu đồ:** Sử dụng `recharts` hoặc `chart.js`.
- **Real-time:** Sử dụng polling (mỗi 30 giây) hoặc WebSocket để cập nhật real-time.
- **Database:** Truy vấn dữ liệu thống kê từ database (PostgreSQL hoặc MongoDB).
- **Email:** Sử dụng `nodemailer` hoặc Emaloo v1.0.0 để gửi email thông báo.

### Ràng buộc phi chức năng
- **Hiệu năng:**
  - Dashboard load trong < 3 giây.
  - Biểu đồ render trong < 2 giây.
  - Hỗ trợ hàng nghìn bản backup trong lịch sử.

- **Khả năng mở rộng:**
  - Cache dữ liệu thống kê để giảm tải database.
  - Hỗ trợ phân trang cho lịch sử backup/restore.

- **Bảo mật:**
  - Chỉ người dùng được cấp quyền mới có thể xem dashboard.
  - Không hiển thị thông tin nhạy cảm (password, credentials) trên dashboard.

---

## 5. Edge Cases

| ID | Edge case | Xử lý kỳ vọng |
|----|-----------|----------------|
| EC-6.1 | Không có CSDL nào được kết nối | Hiển thị thông báo: "Chưa có CSDL nào được kết nối. Hãy thêm kết nối để bắt đầu." |
| EC-6.2 | Không có bản backup nào | Hiển thị thông báo: "Chưa có bản backup nào. Hãy thực hiện backup đầu tiên." |
| EC-6.3 | Không có hoạt động backup/restore gần đây | Hiển thị thông báo: "Chưa có hoạt động backup/restore gần đây." |
| EC-6.4 | Dữ liệu thống kê không cập nhật (cache cũ) | Hiển thị thời gian cập nhật lần cuối. Cho phép làm mới thủ công (nút "Refresh"). |
| EC-6.5 | Biểu đồ không có dữ liệu (khoảng thời gian không có backup) | Hiển thị biểu đồ trống với thông báo: "Không có dữ liệu trong khoảng thời gian này." |
| EC-6.6 | Quá nhiều cảnh báo (hàng chục CSDL chưa backup) | Hiển thị tóm tắt: "X CSDL chưa backup quá Y ngày". Nhấn để xem danh sách đầy đủ. |
| EC-6.7 | Email gửi thông báo thất bại | Ghi log lỗi, hiển thị thông báo in-app cho người dùng. |
| EC-6.8 | CSDL bị xóa nhưng vẫn hiển thị trên dashboard | Tự động loại bỏ CSDL đã xóa khỏi dashboard. |
| EC-6.9 | Backup đang chạy khi dashboard load | Hiển thị trạng thái "Đang chạy" với spinner, cập nhật real-time khi hoàn thành. |
| EC-6.10 | Số lượng bản backup quá lớn (hàng nghìn) | Sử dụng phân trang và lazy loading cho danh sách. Cache dữ liệu thống kê. |
