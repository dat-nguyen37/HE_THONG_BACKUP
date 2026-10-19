# Plan 11 — FileSync: kho lưu trữ Google Drive

> Mở rộng module FileSync (plan 10). Chốt với người dùng 2026-10-19: **hỗ trợ cả 2 cách đăng nhập** (service account + tài khoản Google qua OAuth) và Drive dùng được **cả làm nguồn lẫn đích**.

## 1. Mục tiêu
- Thêm loại kho `gdrive` bên cạnh `sftp`, `ftp`, `s3` — dùng chung form "Kho lưu trữ đích", job, lịch, lịch sử chạy.
- Chép file lớn không nạp vào RAM, tự thử lại và **chép tiếp** khi đứt mạng (resumable upload của Google).
- Không thêm thư viện `googleapis` (~100 MB cài đặt): gọi REST Drive v3 bằng `fetch` (Node 20) + ký JWT bằng `crypto`.

## 2. Đăng nhập
| Cách | Cách lấy | Lưu trong DB (mã hoá AES-256-GCM) | Hạn chế |
|---|---|---|---|
| Service account | Dán / chọn file JSON tải từ Google Cloud | Toàn bộ JSON key | Không có dung lượng riêng → phải dùng **Shared Drive** (Google Workspace) và thêm email service account làm thành viên |
| Tài khoản Google (OAuth) | Nút "Kết nối Google" → popup Google → cấp quyền | `refresh_token` | Cần `GOOGLE_CLIENT_ID/SECRET` (+ `GOOGLE_REDIRECT_URI`). App OAuth ở chế độ *Testing* → Google thu hồi token sau 7 ngày |

Scope: `https://www.googleapis.com/auth/drive` (đọc + ghi, cần cho vai trò nguồn).

### Luồng OAuth (popup)
1. `POST /api/filesync/google/auth-url` (đăng nhập, admin) → URL Google, `state` = JWT `purpose: "google_oauth"` 10 phút (gắn userId).
2. Google → `GET /api/filesync/google/callback?code&state` (không có header auth — xác thực bằng `state`).
3. Backend đổi `code` lấy token, lấy email tài khoản, cất `refresh_token` (đã mã hoá) vào kho tạm trong RAM 15 phút với khoá ngẫu nhiên `connectToken`.
4. Trang callback gửi `postMessage({ type: "infrahub-google", connectToken, email })` về cửa sổ InfraHub (origin = `APP_URL`) rồi tự đóng.
5. Form gửi `google_connect_token` khi test / tạo / sửa kho → backend lấy refresh token từ kho tạm (chỉ đúng user đã tạo).

## 3. Dữ liệu (`filesync_sources`)
- `type` ENUM thêm `gdrive`.
- Cột mới: `gdrive_auth_type` (`service_account` | `oauth`), `gdrive_credentials_encrypted/_iv/_tag` (JSON key hoặc refresh token), `gdrive_account_email`, `gdrive_drive_id` (Shared Drive, null = My Drive), `gdrive_root_folder_id` (thư mục gốc, null = gốc của drive).
- API không bao giờ trả credentials; trả `gdrive_auth_type`, `gdrive_account_email`, `gdrive_drive_id`, `gdrive_root_folder_id`.

## 4. Connector `gdrive.connector.ts` (cùng interface SFTP/FTP/S3)
- Đường dẫn `/a/b/file.zip` tính từ thư mục gốc → tra ID từng cấp (`name = … and '<parent>' in parents and trashed = false`), cache trong phiên.
- `listFiles` (phân trang, bỏ qua file Google Docs/Sheets — không tải được bằng `alt=media`), `openReadStream(path, startAt)` (header `Range`), `uploadFile(path, data, knownSize)` (resumable, khối 8 MiB, mỗi khối thử lại tối đa 5 lần; mất kết nối → hỏi Google đã nhận tới byte nào rồi gửi tiếp), `getSize`, `exists`, `mkdir` (đệ quy), `rename`, `deleteFile` (**chuyển vào thùng rác**, khôi phục được 30 ngày), `getDiskSpace` (`about.storageQuota`).
- File trùng tên khi ghi → cập nhật nội dung file cũ (giữ ID), không tạo bản trùng.
- Lỗi 429/5xx/`rateLimitExceeded` → thử lại có giãn cách.
- `appendAt > 0` không hỗ trợ (giống S3) — engine coi `gdrive` như `s3`: không dùng `.part`, không tự tạo thư mục (connector tự tạo).
- URL API/token cấu hình được qua constructor để test bằng server Drive giả.

## 5. Frontend
- Giao thức thứ 4 "Google Drive" trong form; chọn cách đăng nhập (segment), ô JSON + nút chọn file, nút "Kết nối Google" (popup), ô Shared Drive ID và thư mục gốc (dán ID hoặc link `drive.google.com/drive/folders/…`).
- Hướng dẫn trong form: các bước tạo service account / OAuth client.
- Thẻ kho hiển thị email tài khoản + Shared Drive / thư mục.

## 6. Kiểm tra
- Server Drive giả (scratchpad) cài các endpoint dùng tới → test connector: liệt kê, tạo thư mục, upload resumable nhiều khối, ngắt giữa chừng rồi chép tiếp, đọc có `Range`, ghi đè, thùng rác; `streamCopyFile` nguồn giả → Drive giả.
- Không kiểm tra được với Google thật nếu chưa có credentials → ghi rõ trong ROADMAP.

## 7. Biến môi trường mới
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` (mặc định `<APP_URL>/api/filesync/google/callback`).
