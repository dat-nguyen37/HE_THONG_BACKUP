# Module 00: Xác thực & Phân quyền (Authentication & Authorization)

## 1. Mục tiêu, phạm vi

### Mục tiêu
- Quản lý người dùng và xác thực truy cập hệ thống.
- Phân quyền cơ bản giữa Admin và Viewer.
- Bảo vệ API endpoints bằng JWT authentication.
- Theo dõi lịch sử đăng nhập để audit.

### Phạm vi
- **Trong phạm vi:**
  - Đăng nhập / đăng xuất
  - JWT token authentication (Access Token + Refresh Token)
  - Phân quyền: Admin (full control), Viewer (read-only)
  - Quản lý người dùng (CRUD)
  - Đổi mật khẩu
  - Quên mật khẩu (email reset)
  - Theo dõi lịch sử đăng nhập

- **Ngoài phạm vi (Giai đoạn đầu):**
  - OAuth / Social Login
  - Two-factor authentication (2FA)
  - Phân quyền chi tiết (RBAC phức tạp)
  - SSO (Single Sign-On)

---

## 2. Danh sách Feature + User Story

### Feature 0.1: Đăng nhập

| ID | User Story |
|----|------------|
| US-0.1.1 | Với vai trò người dùng, tôi muốn đăng nhập bằng username/password để truy cập hệ thống. |
| US-0.1.2 | Với vai trò người dùng, tôi muốn thấy thông báo lỗi rõ ràng khi đăng nhập thất bại (sai username, sai password, tài khoản bị khóa). |
| US-0.1.3 | Với vai trò người dùng, tôi muốn hệ thống ghi nhớ đăng nhập (remember me) để không cần nhập lại mật khẩu mỗi lần. |

### Feature 0.2: Đăng xuất

| ID | User Story |
|----|------------|
| US-0.2.1 | Với vai trò người dùng, tôi muốn đăng xuất để kết thúc phiên làm việc. |
| US-0.2.2 | WithEvents vai trò người dùng, tôi muốn token bị vô hiệu hóa ngay sau khi đăng xuất để không ai có thể sử dụng token cũ. |

### Feature 0.3: JWT Token Management

| ID | User Story |
|----|------------|
| US-0.3.1 | Với vai trò hệ thống, tôi muốn sử dụng JWT Access Token (thời hạn ngắn) để xác thực API requests. |
| US-0.3.2 | Với vai trò hệ thống, tôi muốn sử dụng JWT Refresh Token (thời hạn dài) để lấy Access Token mới mà không cần đăng nhập lại. |
| US-0.3.3 | Với vai trò người dùng, tôi muốn tự động làm mới token khi Access Token hết hạn để không bị gián đoạn công việc. |

### Feature 0.4: Phân quyền

| ID | User Story |
|----|------------|
| US-0.4.1 | Với vai trò Admin, tôi muốn có toàn quyền quản lý hệ thống (quản lý kết nối CSDL, backup, restore, người dùng). |
| US-0.4.2 | Với vai trò Viewer, tôi muốn chỉ có quyền xem (dashboard, lịch sử backup) mà không thể thực hiện thao tác thay đổi. |
| US-0.4.3 | Với vai trò hệ thống, tôi muốn kiểm tra quyền trước khi cho phép thực hiện API endpoint. |

### Feature 0.5: Quản lý người dùng

| ID | User Story |
|----|------------|
| US-0.5.1 | Với vai trò Admin, tôi muốn tạo tài khoản mới cho người dùng khác. |
| US-0.5.2 | Với vai trò Admin, tôi muốn chỉnh sửa thông tin người dùng (tên, email, vai trò). |
| US-0.5.3 | WithEvents vai trò Admin, tôi muốn khóa/mở khóa tài khoản người dùng. |
| US-0.5.4 | Với vai trò Admin, tôi muốn xóa tài khoản người dùng không còn sử dụng. |
| US-0.5.5 | Với vai trò Admin, tôi muốn đặt lại mật khẩu cho người dùng. |

### Feature 0.6: Đổi mật khẩu

| ID | User Story |
|----|------------|
| US-0.6.1 | Với vai trò người dùng, tôi muốn đổi mật khẩu hiện tại để bảo mật tài khoản. |
| US-0.6.2 | Với vai trò người dùng, tôi muốn nhập mật khẩu cũ để xác nhận trước khi đổi mật khẩu mới. |

### Feature 0.7: Quên mật khẩu

| ID | User Story |
|----|------------|
| US-0.7.1 | Với vai trò người dùng, tôi muốn đặt lại mật khẩu qua email khi quên mật khẩu. |
| US-0.7.2 | Với vai trò người dùng, tôi muốn nhận email chứa link đặt lại mật khẩu có thời hạn. |

### Feature 0.8: Lịch sử đăng nhập

| ID | User Story |
|----|------------|
| US-0.8.1 | Với vai trò Admin, tôi muốn xem lịch sử đăng nhập của tất cả người dùng để audit. |
| US-0.8.2 | Với vai trò Admin, tôi muốn thấy thông tin: người dùng, thời gian, IP address, trạng thái (thành công/thất bại). |

---

## 3. Acceptance Criteria

### AC-0.1: Đăng nhập
- [ ] Form đăng nhập hiển thị: username, password, checkbox "Remember me".
- [ ] Validate: username không được trống, password không được trống.
- [ ] Khi đăng nhập thành công: trả về Access Token + Refresh Token, chuyển hướng đến Dashboard.
- [ ] Khi đăng nhập thất bại: hiển thị lỗi cụ thể:
  - "Tên đăng nhập không tồn tại"
  - "Mật khẩu không chính xác"
  - "Tài khoản đã bị khóa"
- [ ] Giới hạn số lần đăng nhập sai: khóa tài khoản 15 phút sau 5 lần sai liên tiếp.
- [ ] "Remember me": Refresh Token thời hạn 30 ngày (bình thường: 7 ngày).

### AC-0.2: Đăng xuất
- [ ] Nút "Đăng xuất" hiển thị rõ ràng trên header/sidebar.
- [ ] Khi nhấn "Đăng xuất": xóa token ở client, chuyển hướng đến trang đăng nhập.
- [ ] Token bị đưa vào blacklist (Redis) để không thể sử dụng lại.

### AC-0.3: JWT Token
- [ ] Access Token:
  - Thời hạn: 15 phút
  - Chứa: userId, username, role, iat, exp
  - Ký bằng HS256
- [ ] Refresh Token:
  - Thời hạn: 7 ngày (hoặc 30 ngày nếu "Remember me")
  - Lưu vào database (có thể revoke)
  - Chứa: userId, tokenVersion, iat, exp
- [ ] Khi Access Token hết hạn: trả về 401, client tự động gọi API refresh.
- [ ] Khi Refresh Token hết hạn hoặc bị revoke: yêu cầu đăng nhập lại.

### AC-0.4: Phân quyền
- [ ] Admin có quyền:
  - Quản lý kết nối CSDL (CRUD)
  - Thực hiện backup/restore
  - Quản lý người dùng
  - Xem dashboard và lịch sử
  - Cấu hình hệ thống
- [ ] Viewer có quyền:
  - Xem dashboard
  - Xem lịch sử backup/restore
  - Xem danh sách file backup
  - KHÔNG có quyền: tạo/sửa/xóa kết nối, backup, restore, quản lý người dùng
- [ ] API trả về 403 Forbidden khi Viewer cố gắng thực hiện thao tác không có quyền.

### AC-0.5: Quản lý người dùng
- [ ] Form tạo người dùng: username, password, email, fullName, role (Admin/Viewer).
- [ ] Validate: username unique, email unique, password tối thiểu 8 ký tự.
- [ ] Danh sách người dùng hiển thị: username, fullName, email, role, status, lastLogin.
- [ ] Khóa tài khoản: user không thể đăng nhập, nhưng dữ liệu vẫn được giữ nguyên.
- [ ] Xóa tài khoản: hiển thị xác nhận, chỉ xóa khi user không có dữ liệu liên quan.

### AC-0.6: Đổi mật khẩu
- [ ] Form đổi mật khẩu: mật khẩu hiện tại, mật khẩu mới, xác nhận mật khẩu mới.
- [ ] Validate: mật khẩu mới tối thiểu 8 ký tự, khớp với xác nhận.
- [ ] Sau khi đổi mật khẩu: tất cả token cũ bị vô hiệu hóa, yêu cầu đăng nhập lại.

### AC-0.7: Quên mật khẩu
- [ ] Form nhập email để đặt lại mật khẩu.
- [ ] Gửi email chứa link reset password (thời hạn 1 giờ).
- [ ] Link reset chứa token ngẫu nhiên, chỉ sử dụng được 1 lần.
- [ ] Form đặt mật khẩu mới khi click vào link.
- [ ] Sau khi đặt lại mật khẩu: tất cả token cũ bị vô hiệu hóa.

### AC-0.8: Lịch sử đăng nhập
- [ ] Danh sách hiển thị: username, fullName, thời gian, IP address, User-Agent, trạng thái.
- [ ] Sắp xếp theo thời gian mới nhất trước.
- [ ] Hỗ trợ lọc theo: người dùng, trạng thái, khoảng thời gian.
- [ ] Lưu lịch sử đăng nhập thất bại (sai password) để detect brute force.

---

## 4. Ràng buộc kỹ thuật / Phi chức năng

### Ràng buộc kỹ thuật
- **JWT Library:** `jsonwebtoken` (Node.js)
- **Password Hashing:** `bcryptjs` với salt rounds = 10
- **Token Blacklist:** Redis với TTL = token expiry time
- **Email:** Nodemailer hoặc Emaloo v1.0.0

### Ràng buộc phi chức năng
- **Bảo mật:**
  - Password được hash bằng bcrypt trước khi lưu.
  - Không log password ra console hoặc file log.
  - JWT secret lưu trong biến môi trường.
  - HTTPS bắt buộc trong production.

- **Hiệu năng:**
  - Đăng nhập response < 1 giây.
  - Token validation < 100ms.

- **Audit:**
  - Lưu lịch sử đăng nhập (thành công và thất bại).
  - Lưu lịch sử thay đổi quyền.

---

## 5. Edge Cases

| ID | Edge case | Xử lý kỳ vọng |
|----|-----------|----------------|
| EC-0.1 | Đăng nhập sai 5 lần liên tiếp | Khóa tài khoản 15 phút, hiển thị: "Tài khoản tạm khóa do nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút." |
| EC-0.2 | Access Token bị đánh cắp | Thời hạn ngắn (15 phút) giảm thiểu rủi ro. Có thể revoke token qua blacklist. |
| EC-0.3 | Refresh Token bị đánh cắp | Lưu token trong database, có thể revoke. Khi phát hiện bất thường, revoke tất cả token của user. |
| EC-0.4 | User bị xóa nhưng token vẫn valid | Kiểm tra user existence khi validate token. Nếu user không tồn tại, trả về 401. |
| EC-0.5 | User bị khóa nhưng token vẫn valid | Kiểm tra user status khi validate token. Nếu user bị khóa, trả về 403. |
| EC-0.6 | Email reset password không gửi được | Ghi log lỗi, hiển thị: "Không thể gửi email. Vui lòng thử lại sau hoặc liên hệ Admin." |
| EC-0.7 | Link reset password hết hạn | Hiển thị: "Link đặt lại mật khẩu đã hết hạn. Vui lòng yêu cầu link mới." |
| EC-0.8 | Nhiều request refresh token cùng lúc | Sử dụng lock mechanism (Redis) để tránh race condition. |
| EC-0.9 | Username trùng khi tạo user | Validate unique constraint, hiển thị: "Tên đăng nhập đã tồn tại." |
| EC-0.10 | Email trùng khi tạo user | Validate unique constraint, hiển thị: "Email đã được sử dụng." |
