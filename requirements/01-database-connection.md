# Module 01: Quản lý kết nối cơ sở dữ liệu

## 1. Mục tiêu, phạm vi

### Mục tiêu
- Quản lý thông tin kết nối đến các cơ sở dữ liệu (PostgreSQL, MySQL, MongoDB) một cách tập trung và bảo mật.
- Mã hóa thông tin nhạy cảm (username, password) trước khi lưu trữ.
- Kiểm tra tính hợp lệ của kết nối trước khi lưu vào hệ thống.

### Phạm vi
- **Trong phạm vi:**
  - Thêm / sửa / xóa thông tin kết nối CSDL.
  - Mã hóa credentials (AES-256-GCM) trước khi lưu.
  - Test connection trước khi lưu.
  - Hiển thị dung lượng hiện tại của CSDL đã kết nối.
  - Hỗ trợ 3 loại CSDL: PostgreSQL, MySQL, MongoDB.

- **Ngoài phạm vi (Giai đoạn 1):**
  - Hỗ trợ CSDL khác ngoài 3 loại trên (Redis, Elasticsearch, ...).
  - Phân quyền chi tiết cho từng kết nối.

---

## 2. Danh sách Feature + User Story

### Feature 1.1: Thêm kết nối CSDL mới

| ID | User Story |
|----|------------|
| US-1.1.1 | Với vai trò System Admin, tôi muốn thêm thông tin kết nối đến CSDL mới (PostgreSQL/MySQL/MongoDB) để hệ thống có thể thực hiện backup cho CSDL đó. |
| US-1.1.2 | Với vai trò System Admin, tôi muốn nhập thông tin kết nối (host, port, username, password, database name) để hệ thống lưu trữ và sử dụng cho các tác vụ backup. |

### Feature 1.2: Kiểm tra kết nối (Test Connection)

| ID | User Story |
|----|------------|
| US-1.2.1 | Với vai trò System Admin, tôi muốn kiểm tra kết nối đến CSDL trước khi lưu để đảm bảo thông tin kết nối là chính xác. |
| US-1.2.2 | Với vai trò System Admin, tôi muốn thấy thông báo rõ ràng khi kết nối thất bại (sai credentials, host không reachable, timeout) để tôi có thể sửa lỗi kịp thời. |

### Feature 1.3: Sửa thông tin kết nối

| ID | User Story |
|----|------------|
| US-1.3.1 | Với vai trò System Admin, tôi muốn sửa thông tin kết nối CSDL (host, port, username, password, database name) khi có thay đổi mà không cần tạo mới. |

### Feature 1.4: Xóa kết nối CSDL

| ID | User Story |
|----|------------|
| US-1.4.1 | WithEvents vai trò System Admin, tôi muốn xóa kết nối CSDL không còn sử dụng để giữ hệ thống gọn gàng. |
| US-1.4.2 | Với vai trò System Admin, tôi muốn xác nhận trước khi xóa để tránh thao tác nhầm. |

### Feature 1.5: Hiển thị danh sách kết nối

| ID | User Story |
|----|------------|
| US-1.5.1 | Với vai trò System Admin, tôi muốn xem danh sách tất cả CSDL đang kết nối để quản lý tập trung. |
| US-1.5.2 | Với vai trò System Admin, tôi muốn thấy dung lượng hiện tại của từng CSDL để theo dõi và lên kế hoạch backup. |

### Feature 1.6: Mã hóa thông tin nhạy cảm

| ID | User Story |
|----|------------|
| US-1.6.1 | Với vai trò System Admin, tôi muốn thông tin username/password của CSDL được mã hóa trước khi lưu vào database để đảm bảo bảo mật. |

---

## 3. Acceptance Criteria

### AC-1.1: Thêm kết nối CSDL
- [ ] Form nhập liệu hiển thị đầy đủ các trường: host, port, username, password, database name, database type (PostgreSQL/MySQL/MongoDB).
- [ ] Hệ thống validate: host không được trống, port là số hợp lệ (1-65535), username không được trống, password không được trống, database name không được trống.
- [ ] Khi nhấn "Lưu", hệ thống mã hóa password bằng AES-256-GCM trước khi lưu vào database.
- [ ] Thông tin kết nối mới hiển thị trong danh sách kết nối ngay sau khi lưu thành công.

### AC-1.2: Kiểm tra kết nối
- [ ] Nút "Test Connection" hiển thị rõ ràng trên form thêm/sửa kết nối.
- [ ] Khi nhấn "Test Connection", hệ thống thực hiện kết nối thử đến CSDL với thông tin đã nhập.
- [ ] Hiển thị spinner/loading indicator trong quá trình kiểm tra.
- [ ] Khi kết nối thành công: hiển thị thông báo "Kết nối thành công" với màu xanh lá.
- [ ] Khi kết nối thất bại: hiển thị thông báo lỗi cụ thể (ví dụ: "Sai thông tin đăng nhập", "Host không thể kết nối", "Timeout sau 30 giây") với màu đỏ.
- [ ] Thời gian timeout mặc định: 30 giây.

### AC-1.3: Sửa thông tin kết nối
- [ ] Khi chọn "Sửa", form hiển thị đầy đủ thông tin hiện tại (password hiển thị dưới dạng asterisk ****).
- [ ] Khi sửa password, hệ thống mã hóa password mới trước khi lưu.
- [ ] Thông tin cập nhật hiển thị ngay trong danh sách.

### AC-1.4: Xóa kết nối CSDL
- [ ] Khi nhấn "Xóa", hiển thị dialog xác nhận: "Bạn có chắc chắn muốn xóa kết nối [tên database] không?"
- [ ] Nếu có backup đang chạy hoặc đã lên lịch cho CSDL này, hiển thị cảnh báo và yêu cầu hủy backup trước.
- [ ] Sau khi xác nhận xóa, thông tin kết nối bị xóa khỏi database.

### AC-1.5: Hiển thị danh sách kết nối
- [ ] Danh sách hiển thị: tên database, loại CSDL, host, port, dung lượng hiện tại.
- [ ] Hỗ trợ tìm kiếm theo tên database hoặc host.
- [ ] Hiển thị tổng số kết nối đang quản lý.

### AC-1.6: Mã hóa thông tin
- [ ] Password được mã hóa bằng AES-256-GCM trước khi lưu vào database.
- [ ] Khóa mã hóa được lưu trong biến môi trường (.env), không hardcode trong source code.
- [ ] Password không bị log ra console hoặc file log dưới任何形式.

---

## 4. Ràng buộc kỹ thuật / Phi chức năng

### Ràng buộc kỹ thuật
- **Backend:** Node.js (Express hoặc NestJS)
- **Mã hóa:** Sử dụng thư viện crypto tích hợp của Node.js, thuật toán AES-256-GCM.
- **Database quản lý metadata:** PostgreSQL hoặc MongoDB (lưu thông tin kết nối, lịch sử backup).
- **Khóa mã hóa:** Lưu trong biến môi trường ENCRYPTION_KEY trong file .env.

### Ràng buộc phi chức năng
- **Bảo mật:**
  - Không log password ra console hoặc file log.
  - Khóa mã hóa không được hardcode trong source code.
  - Chỉ người dùng được cấp quyền mới có thể truy cập hệ thống.

- **Hiệu năng:**
  - Test Connection timeout: tối đa 30 giây.
  - Thời gian lưu kết nối mới: < 2 giây.

- **Khả năng mở rộng:**
  - Hỗ trợ thêm loại CSDL mới mà không cần thay đổi kiến trúc (dùng pattern Strategy/Adapter).

---

## 5. Edge Cases

| ID | Edge case | Xử lý kỳ vọng |
|----|-----------|----------------|
| EC-1.1 | Host không thể kết nối (firewall, sai IP) | Thông báo lỗi: "Không thể kết nối đến host. Vui lòng kiểm tra lại địa chỉ host và port." |
| EC-1.2 | Sai thông tin đăng nhập (username/password) | Thông báo lỗi: "Thông tin đăng nhập không chính xác." |
| EC-1.3 | Database name không tồn tại | Thông báo lỗi: "Database '[tên]' không tồn tại trên server." |
| EC-1.4 | Timeout khi kết nối (quá 30 giây) | Thông báo lỗi: "Kết nối timeout. Vui lòng kiểm tra lại mạng hoặc tăng thời gian timeout." |
| EC-1.5 | Port không hợp lệ (không phải số, ngoài phạm vi 1-65535) | Validate ngay trên form: "Port phải là số từ 1 đến 65535." |
| EC-1.6 | CSDL đã tồn tại trong hệ thống (trùng host + port + database name) | Thông báo: "Kết nối này đã tồn tại trong hệ thống." |
| EC-1.7 | Xóa CSDL đang có backup đang chạy | Hiển thị cảnh báo: "CSDL này đang có backup đang chạy. Vui lòng chờ hoàn thành hoặc hủy backup trước khi xóa." |
| EC-1.8 | Xóa CSDL đã có lịch backup tự động | Hiển thị cảnh báo: "CSDL này có lịch backup tự động. Hệ thống sẽ tự động hủy lịch sau khi xóa." |
