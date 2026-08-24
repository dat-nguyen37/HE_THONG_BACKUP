# Bản mô tả chức năng: Đồng bộ & Kéo file tự động về máy đích

## 1. Mục tiêu

Xây dựng chức năng cho phép người dùng:

- Cấu hình các **nguồn lưu trữ file** (cloud) mà hệ thống hiện đang dùng để lưu file upload (VPS/SFTP, S3...).
- Cấu hình các **máy đích** để nhận file được kéo về (IP, port, thông tin đăng nhập).
- Thiết lập **quy tắc lọc loại file** cần lấy cho từng máy đích.
- Thiết lập **lịch chạy tự động** để hệ thống định kỳ kéo file từ nguồn về máy đích, không cần thao tác thủ công.

---

## 2. Cấu hình nguồn lưu trữ (Cloud Sources)

Quản lý danh sách các nơi hệ thống đang lưu file upload.

**Thông tin cần lưu theo từng loại:**

| Loại               | Thông tin cấu hình                                                        |
| ------------------ | ------------------------------------------------------------------------- |
| VPS (SFTP/FTP)     | IP, port, username, password hoặc private key, thư mục gốc                |
| S3 / S3-compatible | Access key, secret key, bucket, region, endpoint (nếu dùng S3-compatible) |
| (Mở rộng sau)      | Google Drive, Azure Blob...                                               |

**Yêu cầu:**

- Cho phép thêm/sửa/xoá/bật-tắt từng nguồn.
- Có nút **"Kiểm tra kết nối"** để test trước khi lưu, tránh cấu hình sai mà không biết.
- Toàn bộ password/secret key/private key phải được **mã hoá** trước khi lưu vào cơ sở dữ liệu, không lưu dạng plaintext.
- Dữ liệu cấu hình nhạy cảm (secret) nên tách riêng khỏi bảng hiển thị danh sách, để hạn chế quyền truy cập.

---

## 3. Cấu hình máy đích (Destinations)

Quản lý danh sách các máy sẽ nhận file được kéo về.

**Thông tin cấu hình:**

- Tên gợi nhớ
- IP, port
- Giao thức kết nối (SFTP / FTP / rsync / HTTP agent riêng)
- Thông tin xác thực (username + password hoặc private key), mã hoá khi lưu
- Đường dẫn lưu mặc định trên máy đích (`base_path`)
- Chiến lược xử lý khi file trùng tên: **Ghi đè / Bỏ qua / Đổi tên tự động**
- Trạng thái bật/tắt

**Quy tắc lọc loại file theo từng máy đích:**

- Mỗi máy đích có thể cấu hình nhiều quy tắc, mỗi quy tắc gồm:
  - Loại file cần lấy (theo extension hoặc mimetype, vd `pdf`, `image/*`, `video/mp4`)
  - Nguồn lấy file (có thể giới hạn chỉ lấy từ 1 cloud source cụ thể, hoặc lấy từ tất cả)
  - Thư mục con lưu riêng cho loại file này (tuỳ chọn, nếu để trống sẽ lưu vào `base_path`)
  - Có thể dùng thư mục con dạng mẫu tự động, ví dụ: `{source_name}/{yyyy}/{mm}/{dd}` để tự phân loại theo nguồn và theo ngày, tránh dồn quá nhiều file vào 1 thư mục.
  - Bật/tắt riêng từng quy tắc

**Yêu cầu:**

- Có nút "Kiểm tra kết nối" tương tự như nguồn.
- Kiểm tra dung lượng còn trống trên máy đích trước khi truyền file lớn (nếu giao thức hỗ trợ), tránh lỗi giữa chừng.

---

## 4. Lịch chạy tự động (Schedule)

Cho phép thiết lập lịch để hệ thống tự động kéo file định kỳ, không cần thao tác tay.

**Thông tin cấu hình:**

- Gắn với 1 máy đích cụ thể
- Tần suất chạy (theo dạng cron, hoặc chọn nhanh: mỗi X phút / hằng ngày lúc HH:mm / hằng tuần...)
- Bật/tắt lịch
- Thời điểm chạy gần nhất, thời điểm chạy kế tiếp

**Luồng xử lý khi lịch tới hạn:**

1. Hệ thống xác định các máy đích có lịch cần chạy.
2. Với mỗi máy đích: đọc các quy tắc lọc loại file đã cấu hình → xác định cần lấy loại file gì, từ nguồn nào.
3. Liệt kê file phù hợp trên nguồn (list bucket S3 / list thư mục SFTP...).
4. So sánh với danh sách file đã từng chuyển trước đó (để không tải trùng lặp).
5. Tải file về từ nguồn, ghi vào đúng thư mục đã cấu hình trên máy đích, áp dụng chiến lược xử lý trùng tên nếu cần.
6. Ghi nhận kết quả từng file (thành công/thất bại) và tổng kết cả lượt chạy.
7. Nếu có file lỗi, tự động thử lại theo cơ chế lùi thời gian (retry sau 1 phút, 5 phút, 15 phút...), không thử lại dồn dập.

---

## 5. Theo dõi & Nhật ký (Monitoring & Logs)

- Trang lịch sử các lượt chạy: thời gian bắt đầu/kết thúc, tổng số file, số thành công, số lỗi.
- Chi tiết từng file trong 1 lượt chạy: trạng thái, số lần thử lại, lý do lỗi (nếu có).
- Cảnh báo (email/thông báo trong hệ thống) khi 1 máy đích liên tục lỗi nhiều lượt liên tiếp, tránh việc lỗi âm thầm không ai biết.

---

## 6. Các điểm cần thống nhất thêm

- [ ] Máy đích nhận file bằng cách nào: hệ thống **chủ động đẩy tới** (cần máy đích có IP truy cập được từ server), hay máy đích **tự kéo về** qua agent định kỳ hỏi server (phù hợp khi máy đích ở sau NAT/mạng nội bộ, không mở port ra ngoài được).
- [ ] Người dùng được **nhập tự do đường dẫn lưu** trên máy đích, hay chỉ **chọn từ danh sách thư mục có sẵn** (an toàn hơn, tránh lỗi path traversal, nhưng cần máy đích hỗ trợ liệt kê thư mục).
- [ ] Giới hạn số file/kết nối chạy song song tới cùng 1 máy đích, tránh quá tải.
- [ ] Có cần hỗ trợ chạy thủ công (nút "Chạy ngay") ngoài lịch tự động không.

---

_Tài liệu này tổng hợp từ các trao đổi ban đầu, dùng làm cơ sở để thiết kế chi tiết database và luồng xử lý kỹ thuật ở bước tiếp theo._
