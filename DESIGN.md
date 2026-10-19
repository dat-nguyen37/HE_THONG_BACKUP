# DESIGN.md — Quy tắc giao diện InfraHub (Ecotel Web Backup Manager)

> Nguồn sự thật duy nhất cho giao diện. Viết dựa trên giao diện **đang chạy** (dark, token kiểu Material 3 "Obsidian" trong `frontend/tailwind.config.js`) và chỉ ra những gì cần chuẩn hoá khi thiết kế lại.
> Bản cũ của file này mô tả palette xanh/xám nền sáng, **không khớp code** — đã thay thế. Bản xuất từ Stitch trước đây nằm trong lịch sử git (`design-exports/`).

---

## 1. Định hướng

**Sản phẩm:** công cụ nội bộ cho System Admin / DevOps — theo dõi và thao tác backup, restore, đồng bộ file, máy chủ.

**Tính cách:** kỹ thuật, chính xác, đáng tin. Tham chiếu: Linear, Vercel dashboard, Grafana — không phải landing page.

**Nguyên tắc (theo thứ tự ưu tiên khi xung đột):**
1. **Trạng thái rõ ràng** — người dùng luôn biết job nào đang chạy, lỗi ở đâu, lần chạy gần nhất khi nào.
2. **An toàn trước thao tác nguy hiểm** — restore, xoá, ghi đè phải có xác nhận tương xứng mức rủi ro.
3. **Mật độ thông tin cao nhưng dễ quét** — bảng gọn, số liệu căn phải, nhãn ngắn.
4. **Nhất quán** — một vấn đề, một component. Không tự viết lại modal/nút/badge trong từng module.
5. **Tối giản trang trí** — không gradient, glow, glassmorphism trong màn hình làm việc (chỉ chấp nhận ở trang Auth).

**Chế độ màu:** Dark là mặc định và duy nhất hiện tại. Token phải khai báo qua CSS variables để có thể thêm Light theme sau mà không sửa component.

---

## 2. Màu sắc

### 2.1 Quy tắc
- **Chỉ dùng token.** Cấm hex tuỳ ý (`bg-[#ef4444]`), cấm màu Tailwind thô (`green-500`, `red-500`, `yellow-500`, `blue-500`, `gray-*`) trong component.
- Màu ngữ nghĩa (success/warning/danger/info) chỉ dùng để **biểu đạt trạng thái**, không dùng để trang trí.
- Nền trạng thái dùng biến thể `-container` hoặc màu chính với độ mờ `/10`–`/15`; chữ dùng màu chính.
- Không truyền đạt trạng thái chỉ bằng màu — luôn kèm icon hoặc chữ.

### 2.2 Bảng token — phương án B "Graphite + xanh dương" (chốt 2026-10-19)

Giữ tên token M3 (đã có ~1000 chỗ dùng), giá trị khai báo bằng biến CSS `--c-*` trong `src/index.css`; `tailwind.config.js` chỉ trỏ tới biến (`rgb(var(--c-x) / <alpha-value>)`) nên dùng được `/10`, `/20`. Thêm theme sáng sau này = thêm một khối biến, không sửa component.

| Nhóm | Token Tailwind | Giá trị | Dùng cho |
|---|---|---|---|
| Nền | `background` / `surface` | `#0d0f12` | Nền trang |
| | `surface-container-lowest` | `#090b0e` | Input, vùng code/log |
| | `surface-container-low` | `#14171c` | Sidebar, card, bảng |
| | `surface-container` | `#1b1f25` | Modal, dropdown, header bảng, hàng hover |
| | `surface-container-high` | `#222730` | Hàng được chọn, mục menu active, toast |
| | `surface-container-highest` | `#2a2f38` | Chip, nền thanh tiến trình, badge trung tính |
| Chữ | `on-surface` | `#e6e8eb` | Chữ chính |
| | `on-surface-variant` | `#9aa3ae` | Chữ phụ, nhãn, header bảng |
| | `outline` | `#6b7480` | Placeholder, chữ vô hiệu, icon phụ |
| Viền | `outline-variant` | `#2a3039` | Viền card, input, đường kẻ bảng |
| Nhấn | `primary` | `#6ea0ff` | Link, icon active, focus ring, trạng thái *đang chạy* (chữ) |
| | `primary-container` / `on-primary-container` | `#2f6fef` / `#ffffff` | **Nền nút chính**, thanh tiến trình |
| | `secondary` = `info` | `#5fb7ea` | Thông tin |
| | `tertiary` | `#f0a868` | Điểm nhấn hiếm |
| Trạng thái | `success` / `success-container` | `#3ecf8e` / `#0f2e1f` | Hoàn thành, kết nối OK |
| | `warning` / `warning-container` | `#e8a93a` / `#33260a` | Cảnh báo, lâu chưa backup |
| | `error` / `error-container` / `on-error-container` | `#f2555a` / `#3a1517` / `#ff9a9d` | Thất bại; nút nguy hiểm = `error-container` + `on-error-container` |

> Nút chính dùng `bg-primary-container text-on-primary-container` (component `Button variant="primary"`), **không** dùng `bg-primary` — `primary` là màu chữ/icon.

Màu loại CSDL: chỉ ở `DB_TYPE_CONFIG` (`shared/types`) và chỉ hiển thị qua `<DbTypeTag>` (ô vuông 8px + tên).

### 2.3 Cách khai báo

```css
/* src/index.css */
:root {
  --c-background: 13 15 18;   /* #0d0f12 — dạng "R G B" để dùng /alpha */
  --c-success: 62 207 142;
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

**Bo góc — sửa lại thang hiện tại** (đang có `lg`=4px < `md`=6px và `full`=12px làm avatar/dot không tròn):

| Token | Giá trị mới | Dùng cho |
|---|---|---|
| `rounded-sm` | 4px | Badge, chip, checkbox |
| `rounded` / `rounded-md` | 6px | Input, nút |
| `rounded-lg` | 8px | Card, bảng, dropdown |
| `rounded-xl` | 12px | Modal, panel lớn |
| `rounded-full` | 9999px | Avatar, chấm trạng thái, pill đếm |

> Đổi thang này sẽ đổi diện mạo toàn bộ trang — làm trong cùng đợt redesign, kiểm tra từng màn.

**Độ sâu:** trên nền tối, phân tầng bằng **màu surface + viền `outline-variant`**, không dùng bóng. Chỉ modal/dropdown dùng `shadow-xl shadow-black/40`.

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

- Thời lượng: 150ms (hover/màu), 200ms (modal/drawer/dropdown), 300ms tối đa.
- Easing `ease-out` khi xuất hiện, `ease-in` khi biến mất.
- Chỉ dùng chuyển động để báo trạng thái (đang chạy, đang tải). Tôn trọng `prefers-reduced-motion`.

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
