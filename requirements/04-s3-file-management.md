# Module 04: Quản lý file backup trên S3

## 1. Mục tiêu, phạm vi

### Mục tiêu
- Quản lý toàn bộ file backup trên Amazon S3 một cách tập trung.
- Cho phép xem, tải về, và xóa file backup.
- Thống kê dung lượng đã sử dụng trên S3 theo từng CSDL và theo thời gian.

### Phạm vi
- **Trong phạm vi:**
  - Hiển thị danh sách toàn bộ file backup trên S3.
  - Tải file backup về máy.
  - Xóa file backup (có xác nhận trước khi xóa).
  - Thống kê tổng dung lượng đã sử dụng trên S3.

- **Ngoài phạm vi:**
  - Hỗ trợ nhà cung cấp lưu trữ khác ngoài Amazon S3 (Google Cloud Storage, Azure Blob).
  - Sao chép file backup giữa các bucket.

---

## 2. Danh sách Feature + User Story

### Feature 4.1: Hiển thị danh sách file backup

| ID | User Story |
|----|------------|
| US-4.1.1 | WithEvents vai trò System Admin, tôi muốn xem danh sách tất cả file backup trên S3 để quản lý tập trung. |
| US-4.1.2 | Với vai trò System Admin, tôi muốn thấy thông tin: tên file, CSDL nguồn, dung lượng, thời gian tạo, trạng thái. |
| US-4.1.3 | Với vai trò System Admin, tôi muốn lọc file backup theo CSDL, theo thời gian, theo trạng thái. |

### Feature 4.2: Tìm kiếm file backup

| ID | User Story |
|----|------------|
| US-4.2.1 | Với vai trò System Admin, tôi muốn tìm kiếm file backup theo tên file hoặc tên CSDL. |
| US-4.2.2 | Với vai trò System Admin, tôi muốn tìm kiếm file backup theo khoảng thời gian (từ ngày - đến ngày). |

### Feature 4.3: Tải file backup về máy

| ID | User Story |
|----|------------|
| US-4.3.1 | Với vai trò System Admin, tôi muốn tải file backup từ S3 về máy để lưu trữ hoặc restore. |
| US-4.3.2 | Với vai trò System Admin, tôi muốn thấy tiến trình tải file (phần trăm, tốc độ download). |

### Feature 4.4: Xóa file backup

| ID | User Story |
|----|------------|
| US-4.4.1 | Với vai trò System Admin, tôi muốn xóa file backup không cần thiết để giải phóng dung lượng S3. |
| US-4.4.2 | Với vai trò System Admin, tôi muốn xác nhận trước khi xóa để tránh thao tác nhầm. |

### Feature 4.5: Thống kê dung lượng S3

| ID | User Story |
|----|------------|
| US-4.5.1 | Với vai trò System Admin, tôi muốn xem tổng dung lượng đã sử dụng trên S3. |
| US-4.5.2 | Với vai trò System Admin, tôi muốn xem dung lượng theo từng CSDL để biết CSDL nào chiếm nhiều dung lượng nhất. |
| US-4.5.3 | Với vai trò System Admin, tôi muốn xem dung lượng theo thời gian (biểu đồ) để theo dõi xu hướng. |

### Feature 4.6: Xem chi tiết file backup

| ID | User Story |
|----|------------|
| US-4.6.1 | Với vai trò System Admin, tôi muốn xem chi tiết file backup: tên file đầy đủ, đường dẫn S3, CSDL nguồn, thời gian tạo, dung lượng, checksum (nếu có). |

---

## 3. Acceptance Criteria

### AC-4.1: Hiển thị danh sách file backup
- [ ] Danh sách hiển thị: tên file, CSDL nguồn (tên database, loại CSDL), dung lượng, thời gian tạo, trạng thái (Thành công / Đang xử lý / Thất bại).
- [ ] Sắp xếp mặc định theo thời gian tạo mới nhất trước.
- [ ] Hỗ trợ sắp xếp theo: tên file, dung lượng, thời gian tạo.
- [ ] Hỗ trợ phân trang (mặc định 20 file/trang).
- [ ] Hiển thị tổng số file backup.

### AC-4.2: Tìm kiếm file backup
- [ ] Thanh tìm kiếm hiển thị rõ ràng trên giao diện.
- [ ] Tìm kiếm theo tên file (partial match).
- [ ] Tìm kiếm theo tên CSDL (partial match).
- [ ] Tìm kiếm theo khoảng thời gian (date picker từ ngày - đến ngày).
- [ ] Kết quả tìm kiếm hiển thị ngay lập tức (debounce 300ms).

### AC-4.3: Tải file backup về máy
- [ ] Nút "Tải về" hiển thị bên cạnh mỗi file backup.
- [ ] Khi nhấn "Tải về", hệ thống tạo presigned URL để tải trực tiếp từ S3.
- [ ] Presigned URL có thời hạn 1 giờ.
- [ ] Hiển thị tiến trình tải file nếu có thể (tùy thuộc vào trình duyệt).

### AC-4.4: Xóa file backup
- [ ] Nút "Xóa" hiển thị bên cạnh mỗi file backup.
- [ ] Khi nhấn "Xóa", hiển thị dialog xác nhận: "Bạn có chắc chắn muốn xóa file [tên file] không? Hành động này không thể hoàn tác."
- [ ] Nếu file đang được sử dụng để restore, hiển thị cảnh báo: "File này đang được sử dụng trong quá trình restore. Vui lòng chờ hoàn thành trước khi xóa."
- [ ] Sau khi xác nhận xóa, file bị xóa khỏi S3 và database metadata.
- [ ] Hiển thị thông báo "Đã xóa file thành công" sau khi xóa.

### AC-4.5: Thống kê dung lượng S3
- [ ] Hiển thị tổng dung lượng đã sử dụng trên S3 (ví dụ: "Tổng dung lượng: 15.5 GB").
- [ ] Hiển thị dung lượng theo từng CSDL (bảng hoặc biểu đồ).
- [ ] Hiển thị dung lượng theo thời gian (biểu đồ line chart, 30 ngày gần nhất).
- [ ] Hiển thị số lượng file backup theo từng CSDL.

### AC-4.6: Xem chi tiết file backup
- [ ] Khi nhấn vào tên file, hiển thị trang chi tiết với thông tin:
  - Tên file đầy đủ
  - Đường dẫn S3 (s3://bucket/path/to/file)
  - CSDL nguồn (tên database, loại CSDL, host)
  - Thời gian tạo
  - Dung lượng (bytes, KB, MB, GB)
  - Checksum (MD5 hoặc SHA-256, nếu có)
  - Trạng thái

---

## 4. Ràng buộc kỹ thuật / Phi chức năng

### Ràng buộc kỹ thuật
- **AWS SDK:** Sử dụng `@aws-sdk/client-s3` để thao tác với S3.
- **Presigned URL:** Sử dụng `@aws-sdk/s3-request-presigner` để tạo URL tải file.
- **Streaming:** Sử dụng streaming để download file lớn, không load toàn bộ vào RAM.
- **Database:** Lưu metadata file backup vào database (PostgreSQL hoặc MongoDB).

### Ràng buộc phi chức năng
- **Hiệu năng:**
  - Tải danh sách file: < 2 giây.
  - Tạo presigned URL: < 1 giây.
  - Hỗ trợ hàng nghìn file backup trong danh sách.

- **Bảo mật:**
  - Presigned URL có thời hạn ngắn (1 giờ).
  - Không hiển thị AWS credentials trên giao diện.

- **Khả năng mở rộng:**
  - Hỗ trợ phân trang khi số lượng file lớn.
  - Cache metadata file backup để giảm số lần gọi S3 API.

---

## 5. Edge Cases

| ID | Edge case | Xử lý kỳ vọng |
|----|-----------|----------------|
| EC-4.1 | Không có file backup nào trên S3 | Hiển thị thông báo: "Chưa có file backup nào. Hãy thực hiện backup đầu tiên." |
| EC-4.2 | File backup bị xóa trên S3 nhưng metadata vẫn còn trong database | Hiển thị cảnh báo: "File không tồn tại trên S3. Metadata sẽ được dọn dẹp." Tự động xóa metadata. |
| EC-4.3 | Tải file backup thất bại (S3 không phản hồi) | Hiển thị lỗi: "Không thể tải file. Vui lòng thử lại sau." Cho phép thử lại. |
| EC-4.4 | Xóa file backup thất bại (S3 không phản hồi) | Hiển thị lỗi: "Không thể xóa file. Vui lòng thử lại sau." Không xóa metadata. |
| EC-4.5 | File backup quá lớn (>10GB), thời gian tải lâu | Cảnh báo dung lượng file trước khi tải. Sử dụng streaming download. |
| EC-4.6 | Presigned URL hết hạn trong quá trình tải | Tự động tạo presigned URL mới và tiếp tục tải. |
| EC-4.7 | Tìm kiếm không trả về kết quả | Hiển thị thông báo: "Không tìm thấy file backup phù hợp với từ khóa tìm kiếm." |
| EC-4.8 | Thống kê dung lượng không chính xác (do cache) | Hiển thị thời gian cập nhật lần cuối. Cho phép làm mới thủ công. |
| EC-4.9 | File backup có tên trùng lặp | Hiển thị cả hai file với thông tin phân biệt (thời gian tạo, CSDL nguồn). |
| EC-4.10 | AWS credentials hết hạn hoặc không hợp lệ | Hiển thị lỗi: "Không thể kết nối đến S3. Vui lòng kiểm tra lại cấu hình AWS." |
