# CLAUDE.md — Ecotel Web Backup Manager (InfraHub)

Ứng dụng web nội bộ cho System Admin / DevOps: kết nối nhiều CSDL, **backup → MinIO (S3)**, **restore** an toàn, **đồng bộ file** giữa các máy (SFTP/FTP/S3), quản lý **máy chủ SSH + Docker**, cảnh báo & email.

> Tài liệu liên quan: [ROADMAP.md](ROADMAP.md) (việc đã/đang/sẽ làm) · [DESIGN.md](DESIGN.md) (quy tắc giao diện) · [docs/DECISIONS.md](docs/DECISIONS.md) (lịch sử quyết định chi tiết) · [docs/mota.md](docs/mota.md) (PRD) · [docs/dongbo.md](docs/dongbo.md) (đặc tả FileSync)

---

## 1. Quy trình làm việc (bắt buộc)

1. **Trước khi code:** đọc file này, `docs/DECISIONS.md`, và `process/<module>-process.md` của module liên quan. Nếu là module mới, có `plan/<nn>-<module>-plan.md` thì đọc plan.
2. **Module mới:** viết `plan/<nn>-<module>-plan.md` → tạo `process/<nn>-<module>-process.md` → code.
3. **Trong lúc làm:** ghi log vào `process/...-process.md` theo dạng `[ISO timestamp] - <việc> - done - <mô tả>`; mỗi đợt thay đổi lớn thêm mục `## <Tên> - Added YYYY-MM-DD` có `Trạng thái`, `Changes`, `Files Created/Modified`.
4. **Quyết định kiến trúc mới** → thêm vào `docs/DECISIONS.md` theo format: **Bối cảnh → Quyết định → Lý do → File liên quan**.
5. **Xong việc** → cập nhật `ROADMAP.md` (đánh dấu `[x]`, thêm việc phát sinh).
6. **Kiểm tra trước khi báo xong:** `cd backend && npm run build` và `cd frontend && npm run build` phải 0 lỗi TypeScript (chưa có test/lint tự động — xem ROADMAP).
7. Ngôn ngữ: tài liệu, comment, text UI bằng **tiếng Việt**; tên biến/hàm/file bằng tiếng Anh.

---

## 2. Tech stack

| Phần | Công nghệ |
|---|---|
| Backend | Node 20, Express 4, TypeScript 5 (strict, CommonJS), Sequelize 6 + PostgreSQL 15 |
| Lưu trữ backup | MinIO qua `@aws-sdk/client-s3` (+ presigner) — `backend/src/config/minio.ts` |
| Validation | **Joi** (chuẩn). `express-validator` chỉ còn ở auth — không dùng cho code mới |
| Auth | JWT (access 15m / refresh 7d, 30d nếu remember me), bcryptjs 10 rounds, TOTP 2FA (speakeasy) |
| Khác | nodemailer, ssh2, basic-ftp, cron-parser, helmet, cors, morgan |
| Frontend | React 18, Vite 5, TypeScript, Tailwind 3.4, react-router-dom 6, TanStack Query 5 |
| Icon / font | Material Symbols Outlined, Inter (Google Fonts) |
| Hạ tầng | Docker Compose, nginx reverse proxy, GitHub Actions → DockerHub → SSH deploy |

Công cụ dump/restore được gọi qua `child_process` (có sẵn trong image backend): `pg_dump`/`pg_restore`, `mysqldump`/`mysql`, `mongodump`/`mongorestore`, `sqlcmd` (MSSQL).

---

## 3. Lệnh thường dùng

```bash
# Backend (port mặc định 8080)
cd backend && npm run dev        # nodemon + ts-node
cd backend && npm run build      # tsc → dist/
cd backend && npm run db:seed

# Frontend (dev port 3000, proxy/API qua VITE_API_BASE)
cd frontend && npm run dev
cd frontend && npm run build     # tsc -b && vite build

# Docker
make up        # docker compose up --build (backend:8081→8080, postgres:5432, minio:9000/9001)
make clean     # docker compose down
make release   # build + push image ecoteldev/backup-*-img:release-<tag>-<sha>
```

Admin mặc định được seed khi khởi động: `admin` / `Admin@123` (đổi ở môi trường thật).

---

## 4. Cấu trúc thư mục

```
backend/src/
├── index.ts               # app, mount routes, error handler, start schedulers, seed admin
├── config/minio.ts
├── database/config.ts     # tự tạo DB + sequelize.sync({ alter: true })
├── database/models/       # Sequelize models (PascalCase), export qua models/index.ts
├── middlewares/           # auth.middleware.ts, role.middleware.ts
├── utils/                 # checksum, dump-command, restore-command
└── modules/<feature>/
    ├── routes/ controllers/ services/ repositories/ types/ validators/
    └── index.ts           # barrel: export createXRoutes + scheduler singleton

frontend/src/
├── App.tsx                # routes
├── contexts/AuthContext.tsx
├── services/<domain>Api.ts        # API client theo domain, dùng services/api.ts
├── shared/{components,hooks,providers,types,utils}
└── modules/<feature>/
    ├── constants.ts       # enum, status map, config
    ├── hooks/useXxx.ts    # React Query hooks
    ├── components/        # UI tách nhỏ
    └── pages/XxxPage.tsx  # chỉ compose components + hooks
```

Module backend: `auth, connection, backup, restore, file, dashboard, email, alert, ssh, filesync`.
Module frontend: `auth, dashboard, connections, backups, files, filesync, restore, servers, logs` (trang Cảnh báo `/alerts`), `settings`.

---

## 5. Quy tắc Backend

### 5.1 Kiến trúc 4 tầng — Route → Controller → Service → Repository
- **Route** (`xxx.routes.ts`): factory `createXxxRoutes(): Router`, gắn middleware auth/role/validate.
- **Controller** (`xxx.controller.ts`): class, method là arrow function; chỉ đọc request, gọi service, trả response. Không chứa logic nghiệp vụ.
- **Service** (`xxx.service.ts`): object literal singleton, `export default`; chứa logic, mã hoá, gọi connector.
- **Repository** (`xxx.repository.ts`): object literal bọc Sequelize. **Chỉ repository được gọi model.**

```ts
export const createAlertRoutes = (): Router => {
  const router = Router();
  const controller = new AlertController();
  router.use(authMiddleware.requireAuth);
  router.get("/", controller.getAll);
  return router;
};
```

### 5.2 Đặt tên
- File: kebab-case + hậu tố tầng: `filesync-source.service.ts`, `two-factor.validator.ts`.
- Model: PascalCase số ít (`BackupSchedule.ts`), có `XAttributes`/`XCreationAttributes`, `class X extends Model` với `declare`, `tableName` snake_case số nhiều.
- Khoá chính UUID v4. Thuộc tính camelCase trong TS, cột snake_case trong DB (global `underscored: true`, `timestamps: true`).
- Module mới dùng **tiền tố riêng** cho bảng/file/API, ví dụ FileSync: bảng `filesync_*`, file `filesync-*`, API `/api/filesync/*`.

### 5.3 API response
```jsonc
// Thành công
{ "success": true, "data": ... }            // hoặc { success: true, message }
// Danh sách: luôn phân trang (findAndCountAll)
{ "success": true, "data": { "items": [], "total": 25, "page": 1, "totalPages": 3 } }
// Lỗi
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [] } }
```
Mã lỗi: `UNAUTHORIZED, FORBIDDEN, TOKEN_EXPIRED, INVALID_TOKEN, VALIDATION_ERROR, NOT_FOUND, INTERNAL_ERROR`.
Ném `AppError` (và subclass) từ service — `backend/src/modules/auth/types/auth.types.ts`; controller map `statusCode`/`code`, lỗi lạ → 500 `INTERNAL_ERROR`. Production không lộ `err.message`.

### 5.4 Validation
- Joi schema đặt trong `validators/*.validator.ts` (không viết inline trong route).
- Tuỳ chọn: `{ abortEarly: false, stripUnknown: true }`, gán lại `req.body = value`.
- Dùng `validateBody(schema)` trong `middlewares/validate.middleware.ts` (gán `req.body = value`, lỗi → 400 với message là lỗi đầu tiên). Không copy helper vào file route. Service chỉ nhận trường có trong schema → **không** truyền thẳng `req.body`/`{ ...dto }` vào `Model.update` khi chưa qua `validateBody` (mass-assignment).

### 5.5 Auth & phân quyền
- `authMiddleware.requireAuth` (Bearer JWT) → `req.user: TokenPayload`. Từ chối user `locked`/`inactive`.
- `roleMiddleware.requireAdmin | requireAnyRole | requireRole(...)`; role: `admin`, `viewer`. **Viewer chỉ đọc.**
- Router tài nguyên mới phải gắn ngay sau `requireAuth`: `router.use(roleMiddleware.requireWriteAccess)` (GET cho mọi role, ghi/xoá cần admin). Module chạy lệnh trên máy khác (SSH) dùng `requireAdmin` cho toàn router.
- Khoá tài khoản sau nhiều lần đăng nhập sai; token versioning để thu hồi mọi token.
- 2FA: login trả `{ requires2fa, tempToken }` (JWT 5 phút, `purpose: '2fa'`) → `POST /api/auth/login/2fa`. `verifyAccessToken` từ chối mọi token có `purpose`; temp token chỉ xác thực bằng `verifyTempToken`. Token mục đích đặc biệt mới phải có `purpose` riêng.
- Access token mang `tokenVersion`; `requireAuth` so với `users.token_version` → tăng version (đổi/đặt lại mật khẩu) là thu hồi ngay mọi phiên. Reset token chỉ lưu hash SHA-256.
- Token lưu ở `sessionStorage`; "Ghi nhớ đăng nhập" → `localStorage`. Frontend chỉ đọc/ghi token qua `getAccessToken/setTokens/clearTokens` trong `services/api.ts`.

### 5.6 Bảo mật (không thương lượng)
- Mọi password/secret/private key của CSDL đích, SMTP, SSH, nguồn FileSync phải **mã hoá AES-256-GCM** (`ENCRYPTION_KEY`) trước khi lưu; không bao giờ trả secret về frontend, không log ra console.
- Không nối chuỗi SQL với input người dùng — dùng tham số hoá / Sequelize.
- **Chạy tiến trình con:** dùng `spawn`/`execFileSync` **không có `shell: true`**, không dùng `exec`/`execSync` với chuỗi lệnh. Mỗi cờ và giá trị là 1 phần tử argv; mật khẩu truyền qua env (`PGPASSWORD`, `MYSQL_PWD`, `SQLCMDPASSWORD`); MongoDB qua file `--config` tạm 0600 (`writeMongoToolConfig`) — người gọi phải gọi `cleanup()` của lệnh trong `finally`. Dựng lệnh qua `utils/dump-command.ts` / `restore-command.ts`; kiểm tra giá trị người dùng bằng `utils/command-safety.ts` (`assertSafeArg`, `safeFileComponent`, escape T-SQL, `maskArgs` khi ghi log).
- Lệnh chạy qua SSH (`client.exec`) phải validate/quote mọi giá trị người dùng (containerId, path...).
- Không commit `.env` mới; cấu hình mẫu để trong `.env.example`.

### 5.7 Database & migration
- **Model là nguồn sự thật**: khởi động sẽ tự tạo DB và `sequelize.sync({ alter: true })`. Thư mục `backend/database/migrations/*.sql` là lịch sử, không chạy tự động.
- Thêm model → đăng ký trong `database/models/index.ts`.
- Thay đổi phá vỡ (đổi tên/xoá cột) phải ghi rõ trong process log vì `alter` có thể mất dữ liệu.

### 5.8 Tác vụ nền
- Scheduler là singleton `setInterval` có `start()/stop()`, khởi động trong `index.ts`: backup schedule (60s), retention, SSH health-check (30 phút), FileSync cron.
- Scheduler mới phải được `stop()` trong handler SIGTERM/SIGINT.
- Gửi email/alert theo kiểu **fire-and-forget** — lỗi thông báo không được làm hỏng job chính.

### 5.9 Luồng nghiệp vụ cốt lõi
- **Backup:** dump → nén → upload MinIO → tính SHA256 → xoá file tạm. Trạng thái: `pending → dumping → compressing → uploading → completed | failed | cancelled`.
- **Restore:** xác nhận 2 bước (nhập lại tên DB đích) + **safety snapshot** trước khi ghi đè + verify checksum + ghi `RestoreLog`.
- **Retention:** cấu hình theo từng connection + loại file; scheduler tự xoá bản cũ trên MinIO.
- **SSH:** `ssh2`, chạy lệnh docker qua SSH (không dùng Docker socket), cache kết nối 5 phút idle, log realtime bằng SSE.
- **File lớn:** không bao giờ nạp cả file vào RAM (`readFileSync`, gom Buffer). Upload MinIO/S3 qua `utils/s3-file.ts` (`uploadFileToS3` / `uploadStreamToS3` — multipart), tải về bằng `downloadS3ToFile`. FileSync chép bằng `streamCopyFile` (SFTP/FTP ghi `.part` + `.part.json` rồi đổi tên; tự thử lại và chép tiếp từ byte đang dở; connector mới phải hỗ trợ `openReadStream(path, startAt)`, `uploadFile(path, data, knownSize, appendAt)`, `getSize`, `rename`).
- **FileSync:** `Source` (máy chủ, dùng chung cho nguồn & đích) + `Job` (source+path → dest+path + file_types + lịch) → `Run`/`RunFile` (lịch sử). Connector: `modules/filesync/connectors/{sftp,ftp,s3,gdrive}.connector.ts`. Kho kiểu object (`isObjectStore`: s3, gdrive) ghi thẳng tên thật, không `.part`, connector tự tạo thư mục cha.
- **Google Drive:** REST Drive v3 bằng `fetch` (không dùng `googleapis`). Đăng nhập service account (JSON key, cần Shared Drive) hoặc OAuth (`/api/filesync/google/*`, popup + form hỏi trạng thái theo nonce; `state` là JWT `purpose: "google_oauth"`). Upload resumable theo khối 8 MiB, xoá = chuyển thùng rác. Plan: `plan/11-filesync-gdrive-plan.md`.

### 5.10 Logging
Chưa có thư viện logger: dùng `console.log/error` với prefix emoji hiện có (🔧 ✅ ❌ ⏰). Không log credential.

---

## 6. Quy tắc Frontend

- **Server state = React Query**. Mỗi module có `hooks/useXxx.ts`; queryKey dạng `['backups', params]`. Mutation `invalidateQueries` sau khi thành công. Job đang chạy dùng `refetchInterval` (≈3s) khi status là pending/running.
- **API client:** `services/api.ts` (fetch wrapper, Bearer token trong sessionStorage, tự refresh khi `TOKEN_EXPIRED`). Các `xxxApi.ts` **tự unwrap `res.data`** trước khi trả về.
- **Trang gọn:** page chỉ compose; logic → hooks; enum/status map/label → `constants.ts`; UI → `components/`.
- **Format** (dung lượng, thời gian, cron) chỉ dùng `shared/utils/format.ts` — không viết lại trong service/component.
- **UI** tuân theo [DESIGN.md](DESIGN.md): dùng token màu Tailwind, không hardcode hex/`red-500`; dùng component dùng chung trong `shared/components/`. Theme sáng mặc định, tối qua `useTheme`.
- **Tải dữ liệu:** mỗi khối có query + skeleton + lỗi riêng, không chặn cả trang vì một API. Spinner dùng `<Spinner>` (CSS), không dùng icon `progress_activity`.
- Thao tác nguy hiểm: `const confirm = useConfirm()`; kết quả mutation: `useToast()`; trạng thái: `<StatusBadge status=…>` (map ở `shared/constants/status.ts`); danh sách: `<DataTable>` + `<Pagination>`; ẩn nút ghi với Viewer bằng `useCanWrite()`.
- **Routing:** khai báo trong `App.tsx`. Trang cần đăng nhập là route con của layout `AppShell` (kiểm tra phiên + sidebar + `Suspense`), import bằng `lazyPage(() => import(...))` và thêm vào `PRELOAD_BY_PATH`; trong trang bọc nội dung bằng `DashboardLayout` (header + `<main>`). `/backups` là trang gộp Sao lưu + Đồng bộ file + Lịch chạy (`BackupsSyncPage`, tab qua `?tab=`). Tab trong trang đồng bộ URL bằng `useTabParam`.
- **Text UI tiếng Việt**, ngày giờ format `vi-VN`.

---

## 7. Biến môi trường (backend/.env)

`PORT, NODE_ENV, TRUST_PROXY, CORS_ORIGIN, APP_URL` · `DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD` · `JWT_SECRET, JWT_REFRESH_SECRET, ENCRYPTION_KEY, ADMIN_INITIAL_PASSWORD` · `MINIO_ENDPOINT, MINIO_PUBLIC_ENDPOINT, MINIO_ACCESS_KEY, MINIO_SECRET_KEY, MINIO_BUCKET, MINIO_REGION` · `BACKUP_DIR, RETENTION_CHECK_INTERVAL, RETENTION_MIN_KEEP, STORAGE_CAPACITY_GB` · `GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI` (tuỳ chọn, cho "Kết nối Google").
SMTP **lưu trong DB** (bảng `EmailConfig`), không lấy từ env. Frontend: `VITE_API_BASE`.

---

## 8. Triển khai

- Push `main` → GitHub Actions `deploy-release.yml` → `make release` (build & push DockerHub) → scp `deployment/release/` lên server → `start-app.sh` (pull + up -d).
- nginx (`reverse_proxy/nginx_release.conf`, port 8888): `/` → frontend, `/api/` → backend:8080.

---

## 9. Những điều KHÔNG làm

- Không gọi model Sequelize trực tiếp từ controller/service (đi qua repository).
- Không trả mảng thuần cho API danh sách — luôn `{ items, total, page, totalPages }`.
- Không lưu/trả/log secret dạng plaintext.
- Không dùng `confirm()`/`alert()` native cho thao tác nguy hiểm ở code mới — dùng ConfirmDialog (DESIGN.md).
- Không thêm thư viện lớn (UI kit, state manager, ORM khác) mà chưa ghi quyết định vào `docs/DECISIONS.md`.
- Không refactor module khác "tiện tay" khi đang làm việc ở module này.
