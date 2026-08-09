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

## Checksum Verification (Restore) - Added 2026-08-09

- **Trạng thái:** Done
- **Mô tả:** Verify SHA256 checksum khi restore để đảm bảo file không bị corrupt
- **Files:**
  - `backend/src/services/restore.service.ts` - Verify checksum sau khi download
