# DESIGN.md — Quy tắc giao diện InfraHub (Ecotel Web Backup Manager)

> Nguồn sự thật duy nhất cho giao diện. Khớp với code hiện tại: token trong `frontend/src/index.css`, Tailwind trong `frontend/tailwind.config.js`, component trong `frontend/src/shared/`.

---

## 1. Định hướng

**Sản phẩm:** công cụ nội bộ cho System Admin / DevOps — theo dõi và thao tác backup, restore, đồng bộ file, máy chủ.

**Tính cách:** kỹ thuật, chính xác, đáng tin. Tham chiếu: Linear, Vercel dashboard, Grafana — không phải landing page.

**Nguyên tắc (theo thứ tự ưu tiên khi xung đột):**
1. **Trạng thái rõ ràng** — người dùng luôn biết job nào đang chạy, lỗi ở đâu, lần chạy gần nhất khi nào.
2. **An toàn trước thao tác nguy hiểm** — restore, xoá, ghi đè phải có xác nhận tương xứng mức rủi ro.
3. **Mật độ thông tin cao nhưng dễ quét** — bảng gọn, số liệu căn phải, nhãn ngắn.
4. **Nhất quán** — một vấn đề, một component. Không tự viết lại modal/nút/badge trong từng module.
5. **Trang trí có chừng mực** — gradient chỉ ở logo (`.brand-mark`), avatar và nền trang Auth; màn hình làm việc dùng card trắng, bóng nhẹ, icon trong ô màu nhạt.

**Chế độ màu:** **Sáng là mặc định** (phương án C, chốt 2026-10-19 sau khi người dùng không thích nền đen). **Tối** (phương án B) bật bằng nút mặt trăng ở header → `html[data-theme="dark"]`, lưu `localStorage['infrahub-theme']`; script trong `index.html` đặt theme trước khi vẽ để không nháy màu. Hook: `shared/hooks/useTheme.ts`.

---

## 2. Màu sắc

### 2.1 Quy tắc
- **Chỉ dùng token.** Cấm hex tuỳ ý (`bg-[#ef4444]`), cấm màu Tailwind thô (`green-500`, `red-500`, `yellow-500`, `blue-500`, `gray-*`) trong component.
- Màu ngữ nghĩa (success/warning/danger/info) chỉ dùng để **biểu đạt trạng thái**, không dùng để trang trí.
- Nền trạng thái dùng biến thể `-container` hoặc màu chính với độ mờ `/10`–`/15`; chữ dùng màu chính.
- Không truyền đạt trạng thái chỉ bằng màu — luôn kèm icon hoặc chữ.

### 2.2 Bảng token (sáng mặc định · tối khi `data-theme="dark"`)

Giữ tên token M3, giá trị khai báo bằng biến CSS `--c-*` trong `src/index.css` (`:root` = sáng, `:root[data-theme='dark']` = tối); `tailwind.config.js` chỉ trỏ tới biến (`rgb(var(--c-x) / <alpha-value>)`) nên dùng được `/10`, `/20`. Đổi giá trị = sửa một chỗ.

| Nhóm | Token Tailwind | Sáng | Tối | Dùng cho |
|---|---|---|---|---|
| Nền | `background` | `#f4f6fa` | `#0f1217` | Nền trang |
| | `surface-container-low` | `#ffffff` | `#16191f` | Sidebar, card, bảng |
| | `surface-raised` | `#ffffff` | `#1e2229` | Modal, dropdown, toast |
| | `surface-container-lowest` | `#ffffff` | `#0b0d11` | Input |
| | `surface-container` | `#f5f7fb` | `#1d2128` | Hàng hover, header bảng, vùng phụ trong card |
| | `surface-container-high` | `#edf0f6` | `#242932` | Skeleton, mục được chọn |
| | `surface-container-highest` | `#e2e7ef` | `#2c313a` | Track thanh tiến trình, badge trung tính |
| | `scrim` | `#0f172a` | `#000` | Nền mờ sau modal/drawer (`bg-scrim/50`) |
| Chữ | `on-surface` | `#101828` | `#e6e8eb` | Chữ chính |
| | `on-surface-variant` | `#576275` | `#9aa3ae` | Chữ phụ, nhãn |
| | `outline` | `#858fa1` | `#6b7480` | Placeholder, icon phụ |
| Viền | `outline-variant` | `#e4e8ef` | `#2c323b` | Viền card, input, kẻ bảng |
| Nhấn | `primary` | `#2762de` | `#6ea0ff` | Link, icon active, chữ "đang chạy" |
| | `primary-container` | `#2f6fef` | `#2f6fef` | **Nền nút chính** (chữ trắng), cột biểu đồ |
| | `secondary` / `info` | `#0891b2` / `#0284c7` | `#5fb7ea` | Thông tin, đồng bộ file |
| | `tertiary` | `#7c4dff` | `#a78bfa` | Điểm nhấn biểu đồ, dung lượng, gradient logo |
| Trạng thái | `success` | `#16a34a` | `#3ecf8e` | Hoàn thành, kết nối OK |
| | `warning` | `#d97706` | `#e8a93a` | Cảnh báo |
| | `error` / `error-container` | `#dc2626` / `#fee2e2` | `#f2555a` / `#3a1517` | Thất bại; nút nguy hiểm = `error-container` + `on-error-container` |

> Nút chính dùng `bg-primary-container text-on-primary-container` (component `Button variant="primary"`), **không** dùng `bg-primary` — `primary` là màu chữ/icon.

**Bóng:** `shadow-card` (card, nút phụ), `shadow-card-hover` (card bấm được khi hover), `shadow-pop` (modal, dropdown, toast). Ở theme tối `shadow-card` = không bóng — phân tầng bằng màu surface.

**Ô icon màu:** icon đại diện đặt trong ô `h-9/h-10 rounded-lg bg-<tone>/10 text-<tone>` (KPI, StatStrip, CardHeader `icon`, hàng hoạt động).

Màu loại CSDL: chỉ ở `DB_TYPE_CONFIG` (`shared/types`), hiển thị qua `<DbTypeTag>` hoặc ô icon nền `color + 1f` (thẻ kết nối).

### 2.3 Cách khai báo

```css
/* src/index.css */
:root {
  --c-background: 244 246 250;   /* #f4f6fa — dạng "R G B" để dùng /alpha */
  --c-success: 22 163 74;
  /* ... */
}
:root[data-theme='dark'] {
  --c-background: 15 18 23;
  /* ... */
}
```
```js
// tailwind.config.js
colors: { background: "rgb(var(--c-background) / <alpha-value>)", success: "rgb(var(--c-success) / <alpha-value>)", ... }
```

### 2.4 Thay thế khi refactor

| Đang dùng | Thay bằng |
|---|---|
| `#0a0a0a`, `#181818`, `#111111` (index.css) | `background`, `surface-container-low`, `surface-container-lowest` (đã làm) |
| `green-500`, `#22c55e` | `success` |
| `red-500`, `#ef4444` | `error` (chữ/viền), `error-container` (nền nút nguy hiểm) |
| `yellow-500`, `#f59e0b` | `warning` |
| `blue-500`, `#3b82f6`, `.btn-primary #4d8eff` | `primary` |
| `gray-400/500` | `outline` / `on-surface-variant` |

---

## 3. Chữ

- **Font:** Inter (400/500/600/700). **Mono:** JetBrains Mono (hoặc `ui-monospace`) cho đường dẫn, tên file, cron, checksum, lệnh, log.
- Số liệu trong bảng/thống kê dùng `tabular-nums`.
- Luôn dùng cặp token `font-x text-x` hoặc chỉ `text-x` (token đã kèm line-height/weight). Không dùng `text-[10px]`, không trộn `text-sm/text-lg` với scale.

| Token | Cỡ / dòng / đậm | Dùng cho |
|---|---|---|
| `headline-lg` | 30 / 38 / 600 | Số KPI lớn trên dashboard |
| `headline-lg-mobile` | 24 / 32 / 600 | Số KPI trên mobile |
| `headline-md` | 20 / 28 / 600 | Tiêu đề trang (header) |
| `headline-sm` **(thêm mới — đang dùng ~100 chỗ nhưng chưa định nghĩa)** | 16 / 24 / 600 | Tiêu đề card, modal, section |
| `label-lg` **(thêm mới)** | 14 / 20 / 500 | Chữ trên nút, tab |
| `body-md` | 14 / 20 / 400 | Nội dung chính, ô bảng |
| `body-sm` | 13 / 18 / 400 | Mô tả phụ, helper text |
| `label-md` | 12 / 16 / 500 | Nhãn form, header bảng, badge |
| `label-sm` | 11 / 14 / 600 | Overline, nhãn nhóm sidebar (UPPERCASE, tracking rộng) |

---

## 4. Khoảng cách, bo góc, đổ bóng

**Khoảng cách:** lưới 4px, dùng thang Tailwind mặc định.
- Padding trang: `p-4` (mobile) / `p-6` (≥ sm). Nội dung tối đa `max-w-[1440px]`.
- Card: `p-5`; khoảng cách giữa các card/section: `gap-4` (dày) hoặc `gap-6` (thoáng).
- Trong form: nhãn → input `gap-1.5`; giữa các field `gap-4`.

**Bo góc:**

| Token | Giá trị | Dùng cho |
|---|---|---|
| `rounded-sm` | 4px | Checkbox, chip nhỏ |
| `rounded` / `rounded-md` | 8px | Input, nút |
| `rounded-lg` | 12px | Card, bảng, dropdown, ô icon |
| `rounded-xl` | 16px | Modal, panel lớn |
| `rounded-full` | 9999px | Badge trạng thái (pill), avatar, chấm |

**Độ sâu:** theme sáng = card trắng + viền `outline-variant` + `shadow-card`; theme tối = màu surface + viền. Modal/dropdown/toast dùng `bg-surface-raised shadow-pop`.

---

## 5. Icon

- **Material Symbols Outlined** (đã nạp trong `index.html`). Viết qua component `<Icon name="..." size={20} filled? />` thay vì `<span className="material-symbols-outlined">` lặp lại.
- Kích thước: 16 (trong badge/nút nhỏ), 20 (mặc định, nút, menu), 24 (header, tiêu đề card), 40–48 (empty state).
- `FILL 1` chỉ cho mục đang active (menu sidebar, tab).

| Khái niệm | Icon |
|---|---|
| Tổng quan | `dashboard` |
| Kết nối CSDL | `database` |
| Sao lưu | `backup` |
| Đồng bộ file | `sync` |
| Lịch chạy | `schedule` |
| Khôi phục | `settings_backup_restore` |
| File | `folder` / `description` |
| Máy chủ SSH | `dns` · container: `deployed_code` |
| Nhật ký / cảnh báo | `receipt_long` / `notifications` |
| Cài đặt | `settings` |
| Thành công / lỗi / cảnh báo / đang chạy | `check_circle` / `error` / `warning` / `progress_activity` (xoay) |

Icon loại CSDL (`shared/utils/format.ts`) nên đổi khỏi icon ngẫu nhiên (`pets` cho PostgreSQL) sang icon trung tính `database` + nhãn chữ / màu chấm theo loại.

---

## 6. Bố cục

```
┌──────────────┬──────────────────────────────────────────────┐
│ Logo         │ Header 64px: Tiêu đề trang · [Làm mới] 🔔 ?  │  sticky, blur
│ User         ├──────────────────────────────────────────────┤
│              │ PageHeader: mô tả ngắn · hành động chính (phải)│
│ Nav (240px)  │ Toolbar: tìm kiếm · bộ lọc · tabs             │
│              │ Nội dung: KPI → bảng/lưới card                │
│ Đăng xuất    │ Phân trang                                    │
└──────────────┴──────────────────────────────────────────────┘
```

- **Sidebar** 240px, `surface-container-low`, viền phải `outline-variant`. Mục active: nền `surface-container-high`, chữ + icon `primary`, icon FILL. Dưới `lg`: drawer off-canvas có overlay. Nên thêm chế độ thu gọn 64px (chỉ icon) cho tablet.
- **Header** do `DashboardLayout` render; trang truyền `title`, `onRefresh`, `isRefreshing`. Không tự vẽ header riêng trong page.
- **Thứ tự menu:** Tổng quan · Kết nối · Sao lưu & Đồng bộ · Khôi phục · File · Máy chủ SSH · Nhật ký · Cài đặt.

### Mẫu trang
| Loại | Cấu trúc |
|---|---|
| **Dashboard** | Hàng KPI (4 card) → biểu đồ dung lượng (2 cột) → hoạt động gần đây + sức khoẻ hệ thống. Mỗi khối loading/lỗi độc lập (skeleton riêng). Chưa có kết nối → empty state "Bắt đầu". |
| **Danh sách** | PageHeader + nút chính → toolbar (tìm, lọc trạng thái/loại) → Table (desktop) / Card list (mobile) → Pagination. |
| **Chi tiết** | Breadcrumb/nút quay lại → tiêu đề + StatusBadge + hành động → lưới thông tin (label/value) → tabs (Lịch sử, Log, Cấu hình). |
| **Form** | Modal cho form ≤ 6 trường; trang riêng/drawer cho form dài. Nhóm trường theo section; nút "Kiểm tra kết nối" đặt trước nút "Lưu". |
| **Tiến trình job** | Stepper các giai đoạn (vd. Dump → Nén → Upload → Xác minh) + thanh tiến trình + log cuộn, tự cập nhật bằng polling. |

---

## 7. Component dùng chung

Tất cả nằm trong `frontend/src/shared/`. Module **không** tự viết lại.

| Cần | Dùng |
|---|---|
| Nút | `Button` (`variant`, `size`, `icon`, `loading`), `IconButton` (bắt buộc `label`) — `components/Button.tsx` |
| Form | `Field` + `Input` / `PasswordInput` / `Select` / `Textarea` / `Checkbox` — `components/Field.tsx` |
| Khung | `Card`, `CardHeader`, `InfoItem` — `components/Card.tsx`; `PageHeader` |
| Trạng thái | `StatusBadge`, `Badge`, `StatusDot` — map ở `constants/status.ts` (`STATUS_META`, `isInProgress`) |
| Danh sách | `DataTable` (bảng desktop + thẻ mobile + skeleton/rỗng/lỗi), `Pagination` |
| Điều hướng | `Tabs` (`underline` / `segment`) + `useTabParam` đồng bộ `?tab=` |
| Hộp thoại | `Modal`; xác nhận: `const confirm = useConfirm()` (`providers/ConfirmProvider`, có `typeToConfirm`) |
| Thông báo | `const toast = useToast()` → `toast.success(...)`; `errorMessage(err)` (`providers/ToastProvider`) |
| Trạng thái vùng | `EmptyState`, `ErrorState`, `Skeleton`, `SkeletonRows`, `Spinner`, `LoadingBlock`, `ProgressBar` — `components/States.tsx` |
| Khác | `Icon`, `DbTypeTag`, `cn()` (`utils/cn.ts`) |

### 7.1 Button
| Variant | Class gốc | Khi nào |
|---|---|---|
| `primary` | `bg-primary text-on-primary hover:bg-primary/90` | 1 hành động chính / màn hình |
| `secondary` | `bg-surface-container-highest text-on-surface hover:bg-surface-bright` | Hành động phụ |
| `ghost` | `text-on-surface-variant hover:bg-surface-container-high` | Trong bảng, toolbar |
| `danger` | `bg-error-container text-on-error-container hover:bg-error-container/80` | Xoá, restore, huỷ job |

- Kích thước: `sm` h-8 px-3 · `md` h-9 px-4 (mặc định) · `lg` h-10 px-5. Chữ `label-lg`, `rounded-md`, `gap-2` với icon.
- Trạng thái: `disabled:opacity-50 disabled:cursor-not-allowed`; `loading` hiện spinner thay icon và khoá nút. `active:scale-[0.98]`.
- `IconButton`: vuông h-8/h-9, bắt buộc `aria-label` + tooltip.

### 7.2 Input / Select / Textarea / Field
- `h-9 px-3 rounded-md bg-surface-container-lowest border border-outline-variant text-body-md placeholder:text-outline`
- Focus: `focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none`
- Lỗi: `border-error` + helper text `text-body-sm text-error` bên dưới; có thể dùng `animate-shake` một lần khi submit sai.
- `Field` = nhãn (`label-md on-surface-variant`, dấu `*` cho bắt buộc) + control + helper/error.
- Trường bí mật (password, secret key, private key): có nút hiện/ẩn; khi sửa, để trống = giữ giá trị cũ, placeholder "•••••• (không đổi)".
- Đường dẫn, cron, endpoint: font mono.

### 7.3 Card
`bg-surface-container-low border border-outline-variant rounded-lg p-5`. Header card: tiêu đề `headline-sm` + hành động bên phải. Card bấm được: `hover:bg-surface-container transition-colors`.

### 7.4 StatusBadge — ánh xạ trạng thái thống nhất
`inline-flex items-center gap-1.5 h-6 px-2 rounded-sm text-label-md` + chấm/icon 16px.

| Nhóm | Màu | Trạng thái |
|---|---|---|
| Thành công | `text-success bg-success/10` | completed, success, connected, healthy, active |
| Đang chạy | `text-primary bg-primary/10` + icon xoay | pending*, dumping, compressing, uploading, restoring, verifying, running, syncing |
| Cảnh báo | `text-warning bg-warning/10` | partial, warning, stale (lâu chưa backup), sắp đầy |
| Lỗi | `text-error bg-error/10` | failed, error, disconnected, unhealthy |
| Trung tính | `text-on-surface-variant bg-surface-container-highest` | cancelled, skipped, disabled, inactive, paused |

\* `pending` dùng chấm nhấp nháy chứ không xoay.
Một nguồn duy nhất: `shared/constants/status.ts` export `STATUS_TONE` + nhãn tiếng Việt. Xoá `BACKUP_STATUS_DETAIL` (bản tiếng Anh trùng lặp).

### 7.5 Table
- Khung: card `rounded-lg overflow-hidden`; header `bg-surface-container text-label-md text-on-surface-variant uppercase tracking-wide`, `h-10`.
- Hàng `h-12`, `border-t border-outline-variant`, `hover:bg-surface-container`. Không kẻ sọc.
- Căn: chữ trái, số/dung lượng/thời lượng phải (`tabular-nums`), cột hành động phải.
- Cột thời gian: hiển thị tương đối ("5 phút trước"), tooltip thời gian tuyệt đối.
- Tên dài: `truncate` + `title`; bỏ `white-space: nowrap` toàn cục trong `index.css`.
- Hành động hàng: tối đa 2 IconButton hiện sẵn, còn lại vào menu `more_vert`.
- < `md`: chuyển sang danh sách card.
- Luôn có 3 trạng thái: Skeleton (5 hàng), EmptyState, ErrorState (có nút "Thử lại").

### 7.6 Modal / Drawer / ConfirmDialog
- Overlay `bg-black/60`, panel `bg-surface-container border border-outline-variant rounded-xl shadow-xl`, rộng `sm` 400 / `md` 560 / `lg` 720.
- Cấu trúc: header (tiêu đề `headline-sm` + nút đóng) · body `p-5` cuộn được · footer căn phải (Huỷ → hành động chính).
- Đóng bằng Esc, bấm overlay (trừ khi đang submit hoặc form đã sửa), focus trap, trả focus khi đóng.
- **ConfirmDialog** thay toàn bộ `window.confirm()`:

| Mức rủi ro | Ví dụ | Yêu cầu |
|---|---|---|
| Thấp | Tắt lịch, đánh dấu đã đọc | Không cần xác nhận, cho hoàn tác qua Toast |
| Trung bình | Xoá kết nối/lịch/file backup, huỷ job | ConfirmDialog nút `danger`, nêu rõ đối tượng và hậu quả |
| Cao | Restore ghi đè DB, xoá hàng loạt | Gõ lại tên đối tượng để mở khoá nút + hiển thị thông tin safety snapshot |

### 7.7 Toast
Góc dưới phải (mobile: dưới giữa), tối đa 3, tự ẩn 4s (lỗi: 8s hoặc tới khi đóng). Biến thể success/error/warning/info dùng màu ngữ nghĩa + icon. Dùng cho kết quả mutation; lỗi validate vẫn hiển thị tại field.

### 7.8 Khác
- **Tabs:** gạch chân 2px `primary` cho tab active, chữ `label-lg`. Có số đếm dạng pill. Đồng bộ tab với query string (`?tab=sync`).
- **EmptyState:** icon 48px `outline`, tiêu đề `headline-sm`, 1 dòng mô tả, 1 nút hành động. Gộp 3 bản hiện có thành 1.
- **Skeleton:** `bg-surface-container-high animate-pulse rounded`. Gộp 5 bản `DetailSkeleton` thành `Skeleton` + vài preset.
- **Pagination:** "Hiển thị 1–10 / 25" bên trái, nút trang bên phải; chọn số dòng 10/25/50.
- **Progress:** cao 6px `bg-surface-container-highest`, phần chạy `bg-primary-container`; kèm % và giai đoạn hiện tại.
- **LogViewer:** nền `surface-container-lowest`, font mono 12–13px, màu theo level (info `on-surface-variant`, warn `warning`, error `error`, success `success`), tự cuộn xuống khi đang ở cuối, nút sao chép/tải về.
- **Biểu đồ:** hiện là div thuần; nếu thêm thư viện (recharts) phải ghi DECISIONS. Màu series dùng `primary`, `secondary`, `tertiary`, `success`; trục/lưới `outline-variant`.

---

## 8. Nội dung & định dạng dữ liệu

- **Ngôn ngữ:** toàn bộ text hiển thị bằng tiếng Việt (kể cả "Đăng xuất", "Thử lại", header bảng, thời gian tương đối, mô tả cron). Thuật ngữ kỹ thuật giữ nguyên: backup, restore, cron, SFTP, bucket, container.
- **Giọng văn:** ngắn, trực tiếp, động từ đứng đầu nút: "Sao lưu ngay", "Kiểm tra kết nối", "Lưu", "Huỷ". Không dùng "OK"/"Submit".
- **Thông báo lỗi:** nói chuyện gì xảy ra + làm gì tiếp: "Không kết nối được tới 10.0.0.5:5432 — kiểm tra host và firewall."
- **Ngày giờ:** `vi-VN`, 24h. Đầy đủ `19/10/2026 14:05`; tương đối "vừa xong", "5 phút trước", "hôm qua". Mọi format qua `shared/utils/format.ts`, không gọi `toLocaleString()` trực tiếp.
- **Dung lượng:** `formatFileSize` → `17,5 MB` (1 chữ số thập phân). **Thời lượng:** `4,4 giây`, `2 phút 13 giây`.
- **Cron:** luôn hiện kèm mô tả tiếng Việt ("Hàng ngày lúc 02:00") và lần chạy kế tiếp.
- **Secret:** không bao giờ hiển thị; checksum hiển thị rút gọn `a3f9…c21e` + nút sao chép.

---

## 9. Chuyển động

- Thời lượng: 150ms (hover/màu), 180–240ms (modal/drawer/dropdown), 400ms (nội dung trang xuất hiện), tối đa ~1s cho biểu đồ.
- Easing `cubic-bezier(0.2, 0.7, 0.2, 1)` khi xuất hiện.
- Có sẵn (Tailwind `animate-*` + `index.css`): `fade-up` (nội dung trang — `<main>` của DashboardLayout), `fade-in`, `scale-in` (modal desktop, dropdown), `slide-up` (modal mobile), `grow-y`/`grow-x` (cột/thanh biểu đồ), `ping-soft` (chấm cảnh báo), class `.stagger` (con xuất hiện lần lượt), `.skeleton` (ánh chạy), `.spinner` (vòng xoay CSS).
- Animation có `transform` dùng fill-mode `backwards` — sau khi chạy xong không giữ `transform`, tránh làm hỏng phần tử `position: fixed` bên trong.
- Card bấm được: `hover:-translate-y-0.5 hover:shadow-card-hover`. Số KPI chạy lên bằng `useCountUp`.
- Tôn trọng `prefers-reduced-motion` (đã tắt toàn cục trong `index.css`).

### 9.1 Tải trang (không có màn chờ toàn trang)
- Trang cần đăng nhập nằm trong layout route `AppShell` (`shared/components/AppShell.tsx`): sidebar vẽ một lần, nội dung `React.lazy` + `<Suspense fallback={<PageSkeleton/>}>`. Đang kiểm tra phiên → sidebar thật + skeleton nội dung, không spinner chữ.
- Rê chuột/focus mục menu → tải trước chunk trang (`onNavIntent`); khi trình duyệt rảnh tải nền mọi trang (`usePreloadIdle` trong `App.tsx`).
- **Mỗi khối một query, một skeleton, một lỗi riêng** — không chặn cả trang vì một API chậm (Tổng quan là mẫu). Trang chi tiết chờ bản ghi chính là được phép.
- Không dùng icon font cho spinner: `<Spinner>` / `.spinner` là CSS. Font icon nạp `display=block` và `html.icons-pending` ẩn icon tới khi font sẵn sàng → không lộ chữ "progress_activity".
- `index.html` có màn chờ `#boot` (logo, không chữ) cho lúc JS chưa tải xong.

### 9.2 Biểu đồ
- SVG/HTML tự viết trong `shared/components/Charts.tsx` (`Donut`, `Sparkline`, `Legend`) — không thêm thư viện biểu đồ. Cột chồng theo ngày: `modules/dashboard/components/BackupTrendChart.tsx` (tooltip khi rê chuột).
- Màu lấy từ biến: `rgb(var(--c-success))`… — tự đổi theo theme.

## 10. Responsive

| Breakpoint | Hành vi |
|---|---|
| < 640 (mobile) | Sidebar drawer, KPI 2 cột, bảng → card, modal full-width bottom sheet |
| 640–1023 (tablet) | Sidebar drawer (đề xuất: thu gọn 64px), KPI 2 cột |
| ≥ 1024 | Sidebar cố định 240px, KPI 4 cột |
| ≥ 1440 | Nội dung giới hạn `max-w-[1440px]` |

Vùng bấm tối thiểu 36px desktop / 44px mobile.

## 11. Khả năng truy cập

- Tương phản chữ ≥ 4.5:1 trên nền `surface-container-low` — kiểm tra lại bằng công cụ đo khi chốt giá trị `success`/`warning` mới.
- Focus ring hiển thị cho mọi phần tử tương tác: `focus-visible:ring-2 ring-primary/60 ring-offset-2 ring-offset-background`.
- IconButton có `aria-label`; StatusBadge có chữ, không chỉ màu; modal có `role="dialog" aria-modal aria-labelledby`.
- Log stream / tiến trình: vùng `aria-live="polite"`.
- `<html lang="vi">` (hiện đang `lang="en"`).

---

## 12. Quy ước code UI

- Component dùng chung: `shared/components/<Name>.tsx` (PascalCase), export props type `XxxProps`, có `className` để mở rộng.
- Ghép class bằng helper `cn()` (thêm `clsx` + `tailwind-merge` nếu cần — ghi DECISIONS).
- Không viết class CSS mới trong `index.css` cho component; chỉ giữ base styles, scrollbar, keyframes. Xoá `.surface-card`, `.input-field`, `.db-card`, `.btn-primary` sau khi có component thay thế (`.glass-panel`, `.mesh-gradient` chỉ còn cho trang Auth).
- Module chỉ được thêm component đặc thù nghiệp vụ (vd. `BackupProgressCard`), không thêm primitive.

## 13. Checklist trước khi merge một màn hình

- [ ] Không còn hex/màu Tailwind thô, chỉ token
- [ ] Dùng Button/Input/Modal/StatusBadge/Table chung
- [ ] Có loading (skeleton), empty, error + thử lại
- [ ] Thao tác nguy hiểm có ConfirmDialog đúng mức rủi ro; kết quả mutation báo bằng Toast
- [ ] Text tiếng Việt, ngày giờ/dung lượng qua `format.ts`
- [ ] Kiểm tra ở 375px, 768px, 1280px
- [ ] Điều hướng được bằng bàn phím, focus thấy rõ
