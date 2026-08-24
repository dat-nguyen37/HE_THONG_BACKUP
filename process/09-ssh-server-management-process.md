# 09 - SSH Server Management - Process

> Theo dõi tiến trình triển khai SSH Server Management Module

---

## Trạng thái: ✅ Completed

---

## Phase 1: Backend Foundation ✅

| # | Task | Status |
|---|------|--------|
| 1 | Install `ssh2` + `@types/ssh2` | ✅ |
| 2 | Tạo `SshServer` model | ✅ |
| 3 | Register model in `models/index.ts` | ✅ |
| 4 | Tạo `ssh.types.ts` | ✅ |
| 5 | Tạo `ssh.validator.ts` | ✅ |
| 6 | Tạo `ssh.service.ts` | ✅ |
| 7 | Tạo `ssh.controller.ts` | ✅ |
| 8 | Tạo `ssh.routes.ts` | ✅ |
| 9 | Register routes in `index.ts` | ✅ |
| 10 | TypeScript check | ✅ 0 errors |

## Phase 2: Docker Operations ✅

All Docker operations implemented in `ssh.service.ts`:
- `listContainers()` - `docker ps -a --format json`
- `getContainerDetail()` - `docker inspect`
- `startContainer()`, `stopContainer()`, `restartContainer()`
- `getContainerLogs()` - `docker logs --tail`
- `streamContainerLogs()` - SSE streaming
- `listDirectories()`, `createDirectory()`, `setPermissions()`

## Phase 3: Frontend - Server Management ✅

| # | Task | Status |
|---|------|--------|
| 1 | Tạo `sshApi.ts` | ✅ |
| 2 | Tạo `ServersPage.tsx` | ✅ |
| 3 | Tạo `ServerDetailPage.tsx` | ✅ |
| 4 | Update `App.tsx` routes | ✅ |
| 5 | Update `DashboardLayout.tsx` sidebar | ✅ |
| 6 | Frontend build | ✅ 0 errors |

## Phase 4: Frontend - Container Management ✅ (included in Phase 3)

ServerDetailPage includes:
- Container list with state indicators
- Start/Stop/Restart action buttons
- Logs modal (fetch one-time)
- **Search** by container name, image, or ID
- **Filter** by state: All / Running / Stopped / Paused (with count badges)
- **Pagination** with page numbers, 10 items per page
- Clear filters button when no results
- **Logs Time Range** - Preset: All, 1h, 6h, 24h, 7d + Custom datetime picker
- **Logs Lines** - Select number of lines to fetch: 50, 100, 200, 500, 1000

## Phase 5: Health Check + Dashboard ✅

| # | Task | Status |
|---|------|--------|
| 1 | Tạo `health-check.service.ts` | ✅ |
| 2 | Tạo `health-check-scheduler.service.ts` | ✅ |
| 3 | Cập nhật `dashboard.service.ts` | ✅ |
| 4 | Cập nhật `dashboard.controller.ts` | ✅ |
| 5 | Cập nhật `dashboard.routes.ts` | ✅ |
| 6 | Cập nhật `index.ts` (start scheduler) | ✅ |
| 7 | Cập nhật frontend `dashboardApi.ts` | ✅ |
| 8 | Cập nhật frontend `DashboardPage.tsx` | ✅ |
| 9 | Backend + Frontend build | ✅ 0 errors |

Dashboard新增:
- **DB Connections card** - Tổng số, connected (green), disconnected (red)
- **SSH Servers card** - Tổng số, connected (green), disconnected (red)
- **Health check info** - "Last checked: ... • Auto-checks every 30 minutes"
- Health check scheduler chạy mỗi 30 phút, test toàn bộ connections

## Fix: Health Check decrypt password sai

**Vấn đề:** Health check gọi `(conn as any).getPassword()` nhưng Connection model KHÔNG có method này → trả về empty string → test connection fail

**Nguyên nhân:** Connection model lưu password dạng `passwordEncrypted` + `encryptionIv` + `encryptionTag`, cần decrypt bằng `encryptionService.decrypt()` chứ không có getter method

**Fix:** Dùng `encryptionService.decrypt(conn.passwordEncrypted, conn.encryptionIv, conn.encryptionTag)` thay vì `getPassword()`

**File:** `backend/src/services/health-check.service.ts`

## Fix: MongoDB URI connection không được truyền

**Vấn đề:**
1. Health check test MongoDB fail với "getaddrinfo ENOTFOUND" vì dùng host/port riêng thay vì URI
2. Frontend test connection MongoDB cũng fail vì `connection.service.ts` không truyền `uri`

**Nguyên nhân:** Cả `health-check.service.ts` và `connection.service.ts` đều không truyền field `uri` khi test MongoDB. MongoDB Atlas (mongodb+srv://) BẮT BUỘC phải dùng URI.

**Fix:**
- `health-check.service.ts`: Thêm `uri: conn.uri || undefined` khi gọi `databaseTester.test()`
- `connection.service.ts`: Thêm `uri: connection.uri || undefined` khi gọi `databaseTester.test()`

**Files:** `health-check.service.ts`, `connection.service.ts`

## Fix: MongoDB URI mode - Validation failed khi save/test

**Vấn đề:**
1. Khi edit connection MongoDB ở URI mode, bấm "Update Connection" → "Validation failed"
2. Khi test connection MongoDB ở URI mode → "valid password" error

**Nguyên nhân:**
- Frontend gửi `password: ''` (empty string) khi user không nhập password ở URI mode
- Backend Joi validation `password: Joi.string().min(1)` fail vì empty string length 0
- `testConnectionSchema` cũng bắt buộc passwordeven khi có URI

**Fix:**
- Frontend (`ConnectionsPage.tsx`): Xóa password field khỏi submitData khi empty
- Backend (`connection.validator.ts`): `testConnectionSchema` chỉ bắt buộc password khi KHÔNG có URI

**Files:** `frontend/src/modules/connections/pages/ConnectionsPage.tsx`, `backend/src/validators/connection.validator.ts`

---

## Files đã tạo

### Backend ✅
- `backend/src/database/models/SshServer.ts`
- `backend/src/types/ssh.types.ts`
- `backend/src/validators/ssh.validator.ts`
- `backend/src/services/ssh.service.ts`
- `backend/src/controllers/ssh.controller.ts`
- `backend/src/routes/ssh.routes.ts`
- `backend/src/database/models/index.ts` (updated)
- `backend/src/index.ts` (updated)

### Frontend ✅
- `frontend/src/services/sshApi.ts`
- `frontend/src/modules/servers/types/index.ts`
- `frontend/src/modules/servers/pages/ServersPage.tsx`
- `frontend/src/modules/servers/pages/ServerDetailPage.tsx`
- `frontend/src/App.tsx` (updated)
- `frontend/src/shared/components/DashboardLayout.tsx` (updated)

---

## Decisions

Xem `docs/DECISIONS.md` section "SSH Server Management: ssh2 + Docker qua SSH"

---

## React Query Integration + Component Split - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Refactor ServersPage + ServerDetailPage dùng React Query, tách components

### Changes:
- Tạo custom hooks: `useServers`, `useServer`, `useContainers`, `useSystemInfo`, `useDiskUsage`, `useCreateServer`, `useDeleteServer`, `useConnectServer`, `useContainerAction`, `useTestConnection`
- Tách constants: `SERVER_STATUS_MAP`, `CONTAINER_STATE_MAP`, `CONTAINER_FILTERS`, `ITEMS_PER_PAGE`
- Tách components: `ServerCard`, `ServerFormInline`, `ServersSkeleton`, `EmptyState`, `ServerInfoCard`, `SystemInfoCard`, `DiskUsageCard`, `ContainerCard`, `LogsModal`, `DetailSkeleton`
- ServersPage giảm từ ~230 dòng xuống ~80 dòng
- ServerDetailPage giảm từ ~1069 dòng xuống ~250 dòng

### Files Created:
- `frontend/src/modules/servers/constants.ts` - Constants
- `frontend/src/modules/servers/hooks/useServers.ts` - React Query hooks
- `frontend/src/modules/servers/components/ServerCard.tsx` - Server card
- `frontend/src/modules/servers/components/ServerFormInline.tsx` - Inline form
- `frontend/src/modules/servers/components/ServersSkeleton.tsx` - Loading skeleton
- `frontend/src/modules/servers/components/EmptyState.tsx` - Empty state
- `frontend/src/modules/servers/components/ServerInfoCard.tsx` - Server info
- `frontend/src/modules/servers/components/SystemInfoCard.tsx` - System info
- `frontend/src/modules/servers/components/DiskUsageCard.tsx` - Disk usage
- `frontend/src/modules/servers/components/ContainerCard.tsx` - Container card
- `frontend/src/modules/servers/components/LogsModal.tsx` - Logs viewer
- `frontend/src/modules/servers/components/DetailSkeleton.tsx` - Detail loading

### Files Modified:
- `frontend/src/modules/servers/pages/ServersPage.tsx` - Refactored
- `frontend/src/modules/servers/pages/ServerDetailPage.tsx` - Refactored

---

## SSH Repository Extraction - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Tách DB queries từ ssh.service.ts và health-check.service.ts ra repository

### Changes:
- Tạo `ssh.repository.ts` - SshServer, Connection queries
- Refactor `ssh.service.ts` - Dùng sshRepository thay vì import models trực tiếp
- Refactor `health-check.service.ts` - Dùng sshRepository thay vì import models trực tiếp

### Files Created:
- `backend/src/modules/ssh/repositories/ssh.repository.ts`

### Files Modified:
- `backend/src/modules/ssh/services/ssh.service.ts` - Dùng repository
- `backend/src/modules/ssh/services/health-check.service.ts` - Dùng repository
