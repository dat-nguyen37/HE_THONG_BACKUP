# Dashboard Module - Process Log

## Trạng thái hiện tại
- **Module:** Dashboard (Backend + Frontend)
- **Bắt đầu:** 2026-07-25
- **Trạng thái:** Done

---

## Log

[2026-07-25T15:30:00] - Review plan + design - done - Đọc plan/06-dashboard-plan.md và UI screens (getting started, overview)
[2026-07-25T15:35:00] - Dashboard types - done - Tạo dashboard.types.ts với DashboardOverview, RecentActivity, StorageByConnection
[2026-07-25T15:40:00] - Dashboard service - done - getOverview, getRecentActivity, getStorageByConnection, getStorageByTime
[2026-07-25T15:45:00] - Dashboard controller - done - HTTP handlers: overview, recent-activity, storage-by-connection, storage-by-time
[2026-07-25T15:50:00] - Dashboard routes - done - /api/dashboard với auth middleware
[2026-07-25T15:55:00] - Backend index update - done - Thêm dashboard routes vào Express app
[2026-07-25T16:00:00] - Frontend dashboard API - done - dashboardApi.ts với getOverview, getRecentActivity, getStorageByConnection, getStorageByTime
[2026-07-25T16:05:00] - DashboardPage - done - Empty state (getting started) + Overview cards + Storage chart + Recent activity
[2026-07-25T16:10:00] - Build verify - done - `vite build` thành công

---

## API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | /api/dashboard/overview | System overview stats | Yes |
| GET | /api/dashboard/recent-activity | Recent backups/restores | Yes |
| GET | /api/dashboard/storage-by-connection | Storage grouped by DB | Yes |
| GET | /api/dashboard/storage-by-time | Storage over time | Yes |

## Frontend Pages

| Route | Page | Description |
|-------|------|-------------|
| /dashboard | DashboardPage | Empty state + Overview + Charts + Activity |

## Dashboard States

1. **Empty State (Getting Started)**: Welcome message, 3-step guide, "Waiting for data stream"
2. **Overview State**: 4 stat cards, storage by DB, storage over time chart, recent activity

## Backend Files Created

- `backend/src/types/dashboard.types.ts` - Types & interfaces
- `backend/src/services/dashboard.service.ts` - Business logic
- `backend/src/controllers/dashboard.controller.ts` - HTTP handlers
- `backend/src/routes/dashboard.routes.ts` - Express routes

## Frontend Files Created

- `frontend/src/services/dashboardApi.ts` - API service + helpers
- `frontend/src/pages/DashboardPage.tsx` - Dashboard with empty/overview states

---

## React Query Integration - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Chuyển đổi từ useState/useEffect sang React Query để quản lý state, caching, và loading independent per section
- **Lý do:** Trước đó dùng Promise.all phải đợi tất cả 5 API xong mới render, giờ mỗi section load độc lập

### Changes:
- Cài đặt `@tanstack/react-query`
- Tạo QueryClientProvider wrapper
- Tạo custom hooks cho từng API: `useDashboardOverview`, `useRecentActivity`, `useStorageByConnection`, `useStorageByTime`, `useHealthSummary`
- Mỗi section có skeleton loading riêng
- Stale time: 30s, GC time: 5 phút

### Files Created/Modified:
- `frontend/src/shared/providers/QueryClientProvider.tsx` - QueryClient wrapper (NEW)
- `frontend/src/modules/dashboard/hooks/useDashboard.ts` - Custom hooks (NEW)
- `frontend/src/App.tsx` - Wrap with QueryClientProvider
- `frontend/src/modules/dashboard/pages/DashboardPage.tsx` - Refactor to use React Query

### Benefits:
1. **Independent loading**: Mỗi section load riêng, không phải đợi tất cả
2. **Caching**: Dữ liệu cache 30s, không gọi lại API nếu data còn fresh
3. **Better UX**: Skeleton loading cho từng section thay vì loading chung
4. **Automatic refetch**: Có thể refetch khi window focus

---

## Checksum Verification (Restore) - Added 2026-08-09

- **Trạng thái:** Done
- **Mô tả:** Verify SHA256 checksum khi restore để đảm bảo file không bị corrupt
- **Files:**
  - `backend/src/services/restore.service.ts` - Verify checksum sau khi download

---

## Storage by Database Chart - Added 2026-08-09

- **Trạng thái:** Done
- **Mô tả:** Chuyển đổi danh sách "Storage by Database" từ text list sang horizontal bar chart
- **Changes:**
  - Hiển thị bar chart với màu sắc theo database type
  - Thêm percentage bar so sánh giữa các databases
  - Thêm legend ở dưới cùng
  - Hiển thị total storage
- **Files:**
  - `frontend/src/pages/DashboardPage.tsx` - Cập nhật Storage by Database section

---

## Alert System - Added 2026-08-09

- **Trạng thái:** Done
- **Mô tả:** Hệ thống cảnh báo tự động cho backup/restore failures và storage warnings

### Alert Types:
| Type | Severity | Mô tả |
|------|----------|-------|
| `backup_failed` | error | Backup thất bại |
| `restore_failed` | error | Restore thất bại |
| `no_backup` | warning | Chưa có backup X ngày |
| `storage_warning` | warning | Dung lượng gần đầy |

### Files:
- `backend/src/database/models/Alert.ts` - Model
- `backend/src/services/alert.service.ts` - Service
- `backend/src/controllers/alert.controller.ts` - Controller
- `backend/src/routes/alert.routes.ts` - Routes
- `frontend/src/services/alertsApi.ts` - API service
- `frontend/src/components/AlertDropdown.tsx` - Alert dropdown component
- `frontend/src/components/DashboardLayout.tsx` - Integrate AlertDropdown

### API Endpoints:
| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | /api/alerts | Get all alerts |
| GET | /api/alerts/unread-count | Get unread count |
| PATCH | /api/alerts/:id/read | Mark as read |
| PATCH | /api/alerts/read-all | Mark all as read |
| PATCH | /api/alerts/:id/dismiss | Dismiss alert |

### Frontend Pages:
| Route | Page | Mô tả |
|-------|------|-------|
| /logs | LogsPage | Danh sách alerts với filters và pagination |

### Sidebar:
- Thêm link "Logs" vào sidebar navigation

### Pagination:
- Backend: `GET /api/alerts?page=1&limit=10&severity=error`
- Frontend: LogsPage với pagination controls

## Dashboard insights + giao diện sáng - Added 2026-10-19

**Trạng thái:** done

**Changes**
- [2026-10-19T00:00:00+07:00] - API insights - done - `GET /api/dashboard/insights?days=` (1–90, mặc định 14): xu hướng sao lưu theo ngày giờ VN (completed/failed/size), đếm theo trạng thái + tỉ lệ thành công + thời gian TB, khôi phục, lịch (tổng/bật/lỗi + 5 lịch sắp chạy), đồng bộ file (tác vụ, lần chạy, số file), dung lượng/sức chứa (`STORAGE_CAPACITY_GB`)
- [2026-10-19T00:00:00+07:00] - Trang Tổng quan - done - KPI (count-up, sparkline), biểu đồ cột chồng 7/14/30 ngày có tooltip, vòng kết quả, tình trạng hệ thống, lịch sắp chạy, dung lượng theo CSDL (vòng), hoạt động gần đây, thao tác nhanh; mỗi khối tải/lỗi độc lập
- [2026-10-19T00:00:00+07:00] - Bỏ phần cũ - done - `OverviewCards`, `StorageByTimeChart`, hook/API `storage-by-time` phía frontend (endpoint backend vẫn giữ)

**Files Created/Modified**
- backend: `modules/dashboard/{repositories,services,controllers,routes,types}/*`
- frontend: `modules/dashboard/**`, `services/dashboardApi.ts`, `shared/components/Charts.tsx`, `shared/hooks/useCountUp.ts`
- [2026-10-19T00:00:00+07:00] - Health summary - done - `healthCheckService.getHealthSummary` đọc `connections.status` / `ssh_servers.status` trong DB, `lastCheckedAt` lấy từ cache theo user; không còn kết nối thử CSDL/SSH trong request Tổng quan. Cache `healthCache` đổi từ biến toàn cục sang `Map<userId, …>`


## Cảnh báo tự động - Added 2026-10-21

**Trạng thái:** done

**Changes**
- [2026-10-21T00:00:00+07:00] - Scheduler - done - `modules/alert/services/alert-check-scheduler.service.ts`: lần đầu sau 2 phút, sau đó mỗi giờ; chạy `alertService.runChecks` cho mọi user `active`; stop() trong SIGTERM/SIGINT
- [2026-10-21T00:00:00+07:00] - Lâu chưa sao lưu - done - `checkMissingBackups`: mỗi CSDL tối đa 1 cảnh báo đang mở, bỏ qua CSDL thêm chưa đủ N ngày, có bản sao lưu mới → tự đóng cảnh báo cũ; nội dung tiếng Việt kèm thời điểm sao lưu thành công gần nhất
- [2026-10-21T00:00:00+07:00] - Kho sắp đầy - done - `checkStorageWarnings`: hạn mức `STORAGE_CAPACITY_GB` (trước cứng 50 GB), ≥95% → mức lỗi, tối đa 1 cảnh báo/ngày
- [2026-10-21T00:00:00+07:00] - Cài đặt - done - `NotificationPreference.missingBackupDays` (mặc định 7) và `storageWarningPercent` (mặc định 80), 0 = tắt; thẻ "Cảnh báo tự động" ở Cài đặt → Thông báo
- [2026-10-21T00:00:00+07:00] - Kiểm tra - done - DB thật: lần 1 tạo 2 cảnh báo "Lâu chưa sao lưu", lần 2 không tạo trùng; dung lượng ngưỡng thấp tạo 1 lần/ngày, 0 = tắt (bản ghi thử đã xoá)

**Files Created/Modified**
- backend: `modules/alert/{index.ts,services/alert.service.ts,services/alert-check-scheduler.service.ts,repositories/alert.repository.ts}`, `database/models/NotificationPreference.ts`, `modules/email/{types,validators,services}`, `index.ts`
- frontend: `services/settingsApi.ts`, `modules/settings/{hooks/useSettings.ts,components/NotificationsTab.tsx,components/AutoAlertsCard.tsx}`, `modules/logs/pages/AlertsPage.tsx`, `shared/components/AppShell.tsx`

## Dải thống kê Khôi phục / Cảnh báo / Kho lưu trữ - Added 2026-10-21

**Trạng thái:** done

**Changes**
- [2026-10-21T00:00:00+07:00] - Backend - done - `GET /api/restores/stats` (`total, completed, failed, cancelled, running, successRate` trên lượt đã kết thúc, `avgDurationMs` của lượt thành công; một truy vấn GROUP BY status). `GET /api/alerts/stats` (`total, unread, error, warning, info, last7Days` — tính trên cảnh báo chưa ẩn)
- [2026-10-21T00:00:00+07:00] - Frontend - done - `StatStrip` trên trang Khôi phục (ô thứ 4: "Đang chạy" khi có lượt chạy, tự làm mới 3s; nếu không thì "Thời gian TB") và Cảnh báo (Chưa đọc / Lỗi / Cảnh báo / 7 ngày qua, làm mới 30s; các thao tác đọc/ẩn invalidate `['alerts']` nên số cập nhật ngay). API thống kê lỗi → ẩn dải, không chặn danh sách. Kho lưu trữ: thanh phân bổ dung lượng theo CSDL (4 lớn nhất + Khác) trong `StorageStatsCard`, dùng `byConnection` sẵn có
- [2026-10-21T00:00:00+07:00] - Kiểm tra - done - gọi API với dữ liệu dev; chụp màn hình sáng/tối 2 trang

**Files Created/Modified**
- backend: `modules/restore/{routes,controllers,services,repositories}/restore.*.ts`, `modules/alert/{routes,controllers,services,repositories}/alert.*.ts`
- frontend: `services/{restoresApi,alertsApi,filesApi}.ts`, `modules/restore/{hooks/useRestores.ts,pages/RestorePage.tsx}`, `modules/logs/{hooks/useAlerts.ts,pages/AlertsPage.tsx}`, `modules/files/components/StorageStatsCard.tsx`
