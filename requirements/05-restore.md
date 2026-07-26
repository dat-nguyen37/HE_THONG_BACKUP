# Module 05: Phục hồi dữ liệu (Restore)

## 1. Mục tiêu, phạm vi

### Mục tiêu
- Cho phép phục hồi dữ liệu từ file backup đã lưu trên S3.
- Đảm bảo an toàn bằng xác nhận 2 bước và backup an toàn trước khi restore.
- Hiển thị log chi tiết quá trình restore để dễ dàng debug khi có lỗi.

### Phạm vi
- **Trong phạm vi:**
  - Restore từ file backup đã lưu trên S3.
  - Xác nhận 2 bước trước khi restore (nhập tên CSDL đích).
  - Tự động tạo bản backup an toàn (safety snapshot) trước khi restore.
  - Hiển thị log chi tiết quá trình restore.

- **Ngoài phạm vi:**
  - Restore incremental (chỉ restore phần thay đổi).
  - Restore từ file backup local (không qua S3).

---

## 2. Danh sách Feature + User Story

### Feature 5.1: Chọn file backup để restore

| ID | User Story |
|----|------------|
| US-5.1.1 | Với vai trò System Admin, tôi muốn chọn 1 file backup từ danh sách trên S3 để thực hiện restore. |
| US-5.1.2 | Với vai trò System Admin, tôi muốn thấy thông tin chi tiết của file backup đã chọn (CSDL nguồn, thời gian tạo, dung lượng) trước khi xác nhận restore. |

### Feature 5.2: Chọn CSDL đích để restore

| ID | User Story |
|----|------------|
| US-5.2.1 | Với vai trò System Admin, tôi muốn chọn CSDL đích để restore dữ liệu vào (có thể là CSDL khác với CSDL nguồn). |
| US-5.2.2 | Với vai trò System Admin, tôi muốn thấy thông tin CSDL đích (tên, loại, host, dung lượng hiện tại) trước khi xác nhận restore. |

### Feature 5.3: Xác nhận 2 bước trước khi restore

| ID | User Story |
|----|------------|
| US-5.3.1 | Với vai trò System Admin, tôi muốn xác nhận 2 bước trước khi restore để tránh thao tác nhầm. |
| US-5.3.2 | Với vai trò System Admin, tôi muốn nhập lại tên CSDL đích để xác nhận rằng tôi hiểu rõ dữ liệu sẽ bị ghi đè. |

### Feature 5.4: Tự động backup an toàn trước khi restore

| ID | User Story |
|----|------------|
| US-5.4.1 | Với vai trò System Admin, tôi muốn hệ thống tự động tạo bản backup an toàn (safety snapshot) của CSDL đích trước khi restore để có thể hoàn tác nếu restore sai. |
| US-5.4.2 | Với vai trò System Admin, tôi muốn biết thông tin bản backup an toàn đã tạo (tên file, thời gian tạo) để có thể restore lại nếu cần. |

### Feature 5.5: Thực hiện restore

| ID | User Story |
|----|------------|
| US-5.5.1 | Với vai trò System Admin, tôi muốn hệ thống tải file backup từ S3 về server trước khi restore. |
| US-5.5.2 | WithEvents vai trò System Admin, tôi muốn hệ thống giải nén file backup và restore dữ liệu vào CSDL đích. |
| US-5.5.3 | Với vai trò System Admin, tôi muốn thấy tiến trình restore real-time (tải file, giải nén, restore). |

### Feature 5.6: Hiển thị log chi tiết quá trình restore

| ID | User Story |
|----|------------|
| US-5.6.1 | Với vai trò System Admin, tôi muốn thấy log chi tiết quá trình restore (thời gian bắt đầu, thời gian hoàn thành, số bản ghi đã restore, lỗi nếu có). |
| US-5.6.2 | Với vai trò System Admin, tôi muốn thấy thông báo lỗi rõ ràng khi restore thất bại để khắc phục vấn đề. |

### Feature 5.7: Xem lịch sử restore

| ID | User Story |
|----|------------|
| US-5.7.1 | Với vai trò System Admin, tôi muốn xem lịch sử các lần restore đã thực hiện. |
| US-5.7.2 | Với vai trò System Admin, tôi muốn thấy thông tin: file backup đã dùng, CSDL đích, thời gian, trạng thái, log chi tiết. |

---

## 3. Acceptance Criteria

### AC-5.1: Chọn file backup để restore
- [ ] Dropdown hoặc danh sách hiển thị tất cả file backup trên S3.
- [ ] Khi chọn file, hiển thị thông tin: tên file, CSDL nguồn (tên database, loại CSDL), thời gian tạo, dung lượng.
- [ ] Nút "Restore" chỉ enabled khi đã chọn file backup.
- [ ] Nếu không có file backup nào, hiển thị thông báo: "Chưa có file backup nào. Hãy thực hiện backup trước."

### AC-5.2: Chọn CSDL đích để restore
- [ ] Dropdown hiển thị tất cả CSDL đã kết nối.
- [ ] Khi chọn CSDL đích, hiển thị thông tin: tên database, loại CSDL, host, dung lượng hiện tại.
- [ ] Validate: CSDL đích phải cùng loại với CSDL nguồn (ví dụ: không thể restore backup PostgreSQL vào MySQL).
- [ ] Nếu CSDL đích khác loại với CSDL nguồn, hiển thị lỗi: "Không thể restore backup [loại nguồn] vào CSDL [loại đích]."

### AC-5.3: Xác nhận 2 bước
- [ ] Bước 1: Hiển thị tóm tắt thông tin restore:
  - File backup: [tên file]
  - CSDL nguồn: [tên database nguồn]
  - CSDL đích: [tên database đích]
  - Cảnh báo: "Dữ liệu hiện tại trong CSDL đích sẽ bị ghi đè!"
- [ ] Bước 2: Yêu cầu nhập tên CSDL đích để xác nhận:
  - Placeholder: "Nhập tên CSDL đích để xác nhận"
  - Validate: tên nhập vào phải khớp chính xác với tên CSDL đích.
  - Nút "Xác nhận Restore" chỉ enabled khi nhập đúng tên.
- [ ] Nếu nhập sai tên, hiển thị lỗi: "Tên CSDL không khớp. Vui lòng nhập lại."

### AC-5.4: Tự động backup an toàn
- [ ] Trước khi restore, hệ thống tự động tạo bản backup an toàn của CSDL đích.
- [ ] Bản backup an toàn được upload lên S3 với tên: `{database_name}_safety_snapshot_{timestamp}.dump.gz`
- [ ] Hiển thị thông báo: "Đang tạo bản backup an toàn cho CSDL đích..."
- [ ] Nếu tạo bản backup an toàn thất bại, dừng quá trình restore và hiển thị lỗi: "Không thể tạo bản backup an toàn. Restore bị hủy."
- [ ] Sau khi tạo bản backup an toàn thành công, hiển thị thông tin: "Bản backup an toàn đã tạo: [tên file]"

### AC-5.5: Thực hiện restore
- [ ] Các giai đoạn restore được hiển thị rõ ràng:
  1. "Đang tải file backup từ S3..." (0-30%)
  2. "Đang giải nén file backup..." (30-50%)
  3. "Đang restore dữ liệu vào CSDL đích..." (50-100%)
- [ ] Progress bar hiển thị real-time.
- [ ] Sử dụng streaming để tải file lớn, không load toàn bộ vào RAM.
- [ ] Nếu restore thất bại giữa chừng, hiển thị lỗi chi tiết và hướng dẫn khắc phục.

### AC-5.6: Log chi tiết quá trình restore
- [ ] Hiển thị log real-time trong quá trình restore.
- [ ] Log chứa thông tin:
  - Thời gian bắt đầu restore
  - Thời gian hoàn thành restore
  - Số bản ghi đã restore (nếu có thể đếm)
  - Dung lượng file backup
  - Thời gian tải file từ S3
  - Thời gian giải nén
  - Thời gian restore vào CSDL
  - Lỗi chi tiết (nếu có)
- [ ] Log được lưu vào database để xem lại sau.

### AC-5.7: Lịch sử restore
- [ ] Danh sách hiển thị: file backup đã dùng, CSDL nguồn, CSDL đích, thời gian bắt đầu, thời gian hoàn thành, trạng thái.
- [ ] Sắp xếp theo thời gian mới nhất trước.
- [ ] Hỗ trợ lọc theo trạng thái (Thành công / Thất bại / Đang chạy).
- [ ] Nhấn vào lịch sử để xem log chi tiết.

---

## 4. Ràng buộc kỹ thuật / Phi chức năng

### Ràng buộc kỹ thuật
- **Restore tools:** Sử dụng `child_process` để gọi CLI:
  - `pg_restore` hoặc `psql` cho PostgreSQL
  - `mysql` cho MySQL
  - `mongorestore` cho MongoDB
- **AWS SDK:** Sử dụng `@aws-sdk/client-s3` để tải file backup từ S3.
- **Streaming:** Sử dụng streaming để tải và giải nén file lớn.
- **Database:** Lưu lịch sử restore và log vào database (PostgreSQL hoặc MongoDB).

### Ràng buộc phi chức năng
- **An toàn:**
  - Bắt buộc xác nhận 2 bước trước khi restore.
  - Tự động tạo bản backup an toàn trước khi restore.
  - Không cho phép restore nếu không thể tạo bản backup an toàn.

- **Hiệu năng:**
  - Hỗ trợ restore file backup dung lượng lớn (tối thiểu 1GB).
  - Không load toàn bộ file vào RAM (dùng streaming).

- **Độ tin cậy:**
  - Nếu restore thất bại, có thể hoàn tác bằng bản backup an toàn.
  - Log chi tiết để debug khi có lỗi.

---

## 5. Edge Cases

| ID | Edge case | Xử kỳ vọng |
|----|-----------|-------------|
| EC-5.1 | CSDL đích không tồn tại (bị xóa sau khi chọn) | Kiểm tra kết nối CSDL đích trước khi restore, hiển thị lỗi: "CSDL đích không tồn tại hoặc không thể kết nối." |
| EC-5.2 | CSDL đích khác loại với CSDL nguồn | Validate ngay khi chọn CSDL đích, hiển thị lỗi: "Không thể restore backup [loại nguồn] vào CSDL [loại đích]." |
| EC-5.3 | Không thể tạo bản backup an toàn (CSDL đích quá lớn, hết dung lượng) | Dừng quá trình restore, hiển thị lỗi: "Không thể tạo bản backup an toàn. Vui lòng kiểm tra dung lượng ổ đĩa." |
| EC-5.4 | Tải file backup từ S3 thất bại | Hiển thị lỗi: "Không thể tải file backup từ S3. Vui lòng thử lại sau." Cho phép thử lại. |
| EC-5.5 | File backup bị corrupt (không thể giải nén) | Hiển thị lỗi: "File backup bị hỏng hoặc không thể giải nén. Vui lòng thử file backup khác." |
| EC-5.6 | Restore thất bại giữa chừng (mất kết nối CSDL) | Hiển thị lỗi chi tiết, hướng dẫn restore lại từ bản backup an toàn. |
| EC-5.7 | Restore quá lâu (timeout) | Thiết lập timeout mặc định (ví dụ: 4 giờ), nếu vượt quá thì đánh dấu "Thất bại". |
| EC-5.8 | Nhập sai tên CSDL đích khi xác nhận | Validate tên nhập vào phải khớp chính xác, hiển thị lỗi nếu sai. |
| EC-5.9 | File backup quá lớn, server hết dung lượng ổ đĩa | Kiểm tra dung lượng trống trước khi tải file, hiển thị cảnh báo nếu không đủ. |
| EC-5.10 | Bản backup an toàn cũng bị corrupt | Không cho phép restore nếu không thể verify bản backup an toàn. Hiển thị lỗi: "Bản backup an toàn không hợp lệ. Restore bị hủy." |
