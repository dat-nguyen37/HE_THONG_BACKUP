# Database Connection Module - Process Log

## Trạng thái hiện tại
- **Module:** Database Connection (Backend + Frontend)
- **Bắt đầu:** 2026-07-23
- **Trạng thái:** Done

---

## Log

[2026-07-23T19:30:00] - Review design exports - done - Đọc 4 UI screens: empty state, connections list, connection details, add connection form
[2026-07-23T19:35:00] - Connection types - done - Tạo connection.types.ts với DatabaseType, ConnectionStatus, DTOs, Response types
[2026-07-23T19:40:00] - Connection model - done - Sequelize model với UUID, encrypted password, status tracking
[2026-07-23T19:45:00] - Connection repository - done - CRUD operations, findAll/findById/findByName/findByHostPortDb
[2026-07-23T19:50:00] - Encryption service - done - AES-256-GCM encrypt/decrypt cho database passwords
[2026-07-23T19:55:00] - Database tester service - done - Test PostgreSQL, MySQL, MongoDB, Redis connections
[2026-07-23T20:00:00] - Connection service - done - Business logic: getAll, getById, create, update, delete, testConnection, stats, health
[2026-07-23T20:05:00] - Connection validator - done - Joi schemas: createConnection, updateConnection, testConnection
[2026-07-23T20:10:00] - Connection controller - done - HTTP handlers: getAll, getById, create, update, delete, test, testNew, stats, health
[2026-07-23T20:15:00] - Connection routes - done - /api/connections với auth middleware, validation
[2026-07-23T20:20:00] - Backend index update - done - Thêm connection routes vào Express app
[2026-07-23T20:25:00] - Frontend connections API - done - connectionsApi.ts với getAll, getById, create, update, delete, test, testNew, stats, health
[2026-07-23T20:30:00] - ConnectionsPage - done - Empty state + list view với search, health card
[2026-07-23T20:35:00] - AddConnectionPage - done - Form: name, type, host, port, username, password, databaseName + test connection
[2026-07-23T20:40:00] - ConnectionDetailPage - done - Connection info, status badge, test button, delete
[2026-07-23T20:45:00] - Frontend routing - done - /connections, /connections/new, /connections/:id
[2026-07-23T20:50:00] - Dashboard update - done - Thêm link到 Database Connections
[2026-07-23T20:55:00] - Build verify - done - `vite build` thành công
[2026-07-25T16:20:00] - Redesign ConnectionsPage - done - Modal cho Add/Edit thay vì mở trang mới
[2026-07-25T16:25:00] - Hiển thị database name - done - Cards hiển thị conn.databaseName thay vì chỉ conn.type
[2026-07-25T16:30:00] - Thêm chức năng Edit - done - Nút edit trên card, modal edit với pre-filled data
[2026-07-25T16:35:00] - Remove AddConnectionPage - done - Bỏ route /connections/new, dùng modal thay thế
[2026-07-25T16:40:00] - Build verify - done - `vite build` thành công

---

## API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | /api/connections | List all connections | Yes |
| POST | /api/connections | Create connection | Yes |
| GET | /api/connections/:id | Get connection by ID | Yes |
| PUT | /api/connections/:id | Update connection | Yes |
| DELETE | /api/connections/:id | Delete connection | Yes |
| POST | /api/connections/:id/test | Test existing connection | Yes |
| POST | /api/connections/test-new | Test new connection | Yes |
| GET | /api/connections/stats | Get connection stats | Yes |
| GET | /api/connections/health | Get connection health | Yes |

## Frontend Pages

| Route | Page | Description |
|-------|------|-------------|
| /connections | ConnectionsPage | Empty state + list with search |
| /connections/new | AddConnectionPage | Add new connection form |
| /connections/:id | ConnectionDetailPage | Connection details + test |

## Backend Files Created

- `backend/src/types/connection.types.ts` - Types & interfaces
- `backend/src/database/models/Connection.ts` - Sequelize model
- `backend/src/repositories/connection.repository.ts` - DB operations
- `backend/src/services/encryption.service.ts` - AES-256-GCM encryption
- `backend/src/services/database-tester.service.ts` - DB connection testing
- `backend/src/services/connection.service.ts` - Business logic
- `backend/src/validators/connection.validator.ts` - Joi validation
- `backend/src/controllers/connection.controller.ts` - HTTP handlers
- `backend/src/routes/connection.routes.ts` - Express routes

## Frontend Files Created

- `frontend/src/services/connectionsApi.ts` - API service
- `frontend/src/pages/ConnectionsPage.tsx` - List page
- `frontend/src/pages/AddConnectionPage.tsx` - Add form
- `frontend/src/pages/ConnectionDetailPage.tsx` - Detail page

---

## React Query Integration + Component Split - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Chuyển đổi từ useState/useEffect sang React Query, tách components, constants

### Changes:
- Tạo custom hooks: `useConnections`, `useConnection`, `useConnectionHealth`, `useCreateConnection`, `useUpdateConnection`, `useDeleteConnection`, `useTestConnection`
- Tách constants: `DB_TYPE_ICONS`, `STATUS_MAP`, `DB_TYPES`, `EMPTY_FORM`
- Tách components: `ConnectionCard`, `ConnectionFormModal`, `SystemHealth`, `EmptyState`, `ConnectionsSkeleton`
- ConnectionsPage giảm từ ~530 dòng xuống ~100 dòng
- Mutation tự invalidate cache sau khi create/update/delete

### Files Created:
- `frontend/src/modules/connections/constants.ts` - Constants & enums
- `frontend/src/modules/connections/hooks/useConnections.ts` - React Query hooks
- `frontend/src/modules/connections/components/ConnectionCard.tsx` - Card component
- `frontend/src/modules/connections/components/ConnectionFormModal.tsx` - Add/Edit modal
- `frontend/src/modules/connections/components/SystemHealth.tsx` - Health info
- `frontend/src/modules/connections/components/EmptyState.tsx` - Empty state
- `frontend/src/modules/connections/components/ConnectionsSkeleton.tsx` - Loading skeleton

### Files Modified:
- `frontend/src/modules/connections/pages/ConnectionsPage.tsx` - Refactored to use hooks + components

### Benefits:
1. **Independent loading** - Skeleton riêng khi fetch connections
2. **Auto cache invalidation** - CRUD tự invalidate queries
3. **Code reusability** - Hooks dùng được ở nhiều components
4. **Better maintainability** - Mỗi component 1 responsibility

---

## ConnectionDetailPage React Query Refactor - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Refactor ConnectionDetailPage.tsx dùng React Query hooks + tách components

### Changes:
- Dùng `useConnection(id)` thay vì useState/useEffect
- Dùng `useDeleteConnection()` mutation thay vì手动 setState
- Thêm `STATUS_MAP_DETAIL` vào constants.ts (cho detail view)
- Tách components: `ConnectionInfoCard`, `TestResultBanner`, `DetailSkeleton`
- ConnectionDetailPage giảm từ ~170 dòng xuống ~120 dòng

### Files Created:
- `frontend/src/modules/connections/components/ConnectionInfoCard.tsx` - Info card
- `frontend/src/modules/connections/components/TestResultBanner.tsx` - Test result
- `frontend/src/modules/connections/components/DetailSkeleton.tsx` - Loading skeleton

### Files Modified:
- `frontend/src/modules/connections/constants.ts` - Thêm STATUS_MAP_DETAIL
- `frontend/src/modules/connections/pages/ConnectionDetailPage.tsx` - Refactored

## Dung lượng CSDL - Added 2026-10-21

**Trạng thái:** done

**Changes**
- [2026-10-21T00:00:00+07:00] - Backend - done - `database-tester.service.ts`: sau khi kết nối thành công đọc dung lượng (PG `pg_database_size(current_database())`; MySQL tổng `data_length + index_length` của `information_schema.tables` cho `DATABASE()`; MongoDB `dbStats` `dataSize + indexSize` — không dùng `totalSize` vì là số nén trên đĩa, chỉ cập nhật sau checkpoint; MSSQL `SUM(size) * 8192` từ `sys.database_files`). Đọc lỗi (thiếu quyền…) → bỏ qua, kết quả kiểm tra kết nối vẫn thành công
- [2026-10-21T00:00:00+07:00] - Model - done - `connections.size_bytes` (BIGINT), `size_checked_at`; chỉ ghi khi đọc được (lần lỗi giữ số cũ). Response trả `sizeBytes` (Number), `sizeCheckedAt`
- [2026-10-21T00:00:00+07:00] - Frontend - done - thẻ kết nối thêm dòng "Dung lượng"; trang chi tiết "Dung lượng CSDL · đo x phút trước"; dải thống kê trang Kết nối: ô "Loại CSDL" thay bằng "Tổng dung lượng CSDL" (gợi ý "n/m đã đo")
- [2026-10-21T00:00:00+07:00] - Kiểm tra - done - DB dev: PG `web backup` 35.196.051 B (khớp `pg_database_size`), MySQL `qlts` 35.373.056 B; MongoDB container tạm `mongo:7` (đã xoá) khớp `dbStats`; kết nối lỗi → không có `sizeBytes`. MSSQL chưa thử (không có tài khoản SQL Server cục bộ)

**Files Created/Modified**
- backend: `database/models/Connection.ts`, `modules/connection/{services/database-tester.service,services/connection.service,repositories/connection.repository,types/connection.types}.ts`
- frontend: `services/connectionsApi.ts`, `shared/types/index.ts`, `modules/connections/{components/ConnectionCard,pages/ConnectionDetailPage,pages/ConnectionsPage}.tsx`

