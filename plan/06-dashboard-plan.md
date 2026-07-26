# Plan 06: Giám sát & Dashboard

> **Backend Framework:** Express.js - Xem [00-express-architecture.md](./00-express-architecture.md) cho kiến trúc tổng thể.

## 1. Kiến trúc

### 1.1 Components (Frontend)

```
src/
├── components/
│   ├── dashboard/
│   │   ├── DashboardPage.tsx           # Trang dashboard chính
│   │   ├── OverviewCards.tsx           # Cards tổng quan (4 cards)
│   │   ├── RecentActivity.tsx          # Hoạt động gần đây
│   │   ├── StorageChart.tsx            # Biểu đồ dung lượng theo thời gian
│   │   ├── StorageByConnection.tsx     # Dung lượng theo CSDL
│   │   ├── BackupAlerts.tsx            # Cảnh báo backup
│   │   ├── FailedBackups.tsx           # Backup thất bại
│   │   └── QuickActions.tsx            # Các hành động nhanh
│   ├── charts/
│   │   ├── LineChart.tsx               # Biểu đồ đường
│   │   ├── BarChart.tsx                # Biểu đồ cột
│   │   └── PieChart.tsx                # Biểu đồ tròn
│   └── ui/
│       ├── Card.tsx                    # Card component
│       ├── Badge.tsx                   # Badge component
│       └── Alert.tsx                   # Alert component
```

### 1.2 Services (Backend)

```
src/
├── services/
│   ├── dashboard.service.ts            # Business logic dashboard
│   ├── stats.service.ts                # Thống kê tổng hợp
│   ├── alert.service.ts                # Cảnh báo
│   └── activity.service.ts             # Hoạt động gần đây
├── controllers/
│   └── dashboard.controller.ts         # Xử lý request/response
├── repositories/
│   └── dashboard.repository.ts         # Truy vấn database
└── cache/
    └── stats.cache.ts                  # Cache thống kê
```

### 1.3 API Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/dashboard/overview` | Tổng quan hệ thống |
| GET | `/api/dashboard/recent-activity` | Hoạt động gần đây |
| GET | `/api/dashboard/storage-stats` | Thống kê dung lượng |
| GET | `/api/dashboard/storage-by-connection` | Dung lượng theo CSDL |
| GET | `/api/dashboard/storage-by-time` | Dung lượng theo thời gian |
| GET | `/api/dashboard/alerts` | Cảnh báo |
| GET | `/api/dashboard/failed-backups` | Backup thất bại gần đây |
| PUT | `/api/dashboard/config` | Cấu hình cảnh báo |

### 1.4 Database Schema

```sql
-- Bảng cấu hình cảnh báo
CREATE TABLE alert_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Alert thresholds
    days_without_backup_threshold INTEGER DEFAULT 7 CHECK (days_without_backup_threshold > 0),
    
    -- Notification settings
    email_on_failure BOOLEAN DEFAULT true,
    email_on_no_backup BOOLEAN DEFAULT true,
    in_app_notifications BOOLEAN DEFAULT true,
    
    -- Email recipients
    alert_recipients TEXT[],                      # Array of email addresses
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Bảng lưu trữ cảnh báo (in-app)
CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    type VARCHAR(50) NOT NULL CHECK (type IN ('backup_failed', 'no_backup', 'storage_warning', 'restore_failed')),
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('info', 'warning', 'error')),
    
    -- Related entities
    connection_id UUID REFERENCES database_connections(id),
    backup_id UUID REFERENCES backups(id),
    restore_id UUID REFERENCES restores(id),
    
    -- Alert content
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    details JSONB,
    
    -- Status
    is_read BOOLEAN DEFAULT false,
    is_dismissed BOOLEAN DEFAULT false,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index cho truy vấn alert
CREATE INDEX idx_alerts_type ON alerts(type);
CREATE INDEX idx_alerts_is_read ON alerts(is_read) WHERE is_dismissed = false;
CREATE INDEX idx_alerts_created_at ON alerts(created_at DESC);

-- View tổng quan hệ thống
CREATE VIEW system_overview AS
SELECT 
    (SELECT COUNT(*) FROM database_connections WHERE status = 'active') as total_connections,
    (SELECT COUNT(*) FROM backups WHERE status = 'completed') as total_backups,
    (SELECT COALESCE(SUM(compressed_size), 0) FROM backups WHERE status = 'completed') as total_storage_bytes,
    (SELECT COUNT(*) FROM backups WHERE status = 'completed' AND created_at > NOW() - INTERVAL '24 hours') as backups_last_24h,
    (SELECT COUNT(*) FROM restores WHERE status = 'completed' AND created_at > NOW() - INTERVAL '24 hours') as restores_last_24h,
    (SELECT COUNT(*) FROM alerts WHERE is_read = false AND is_dismissed = false) as unread_alerts;

-- View hoạt động gần đây
CREATE VIEW recent_activity AS
SELECT 
    'backup' as activity_type,
    b.id,
    dc.name as connection_name,
    dc.type as database_type,
    b.status,
    b.started_at,
    b.completed_at,
    b.error_message
FROM backups b
JOIN database_connections dc ON b.connection_id = dc.id
UNION ALL
SELECT 
    'restore' as activity_type,
    r.id,
    dc.name as connection_name,
    dc.type as database_type,
    r.status,
    r.started_at,
    r.completed_at,
    r.error_message
FROM restores r
JOIN database_connections dc ON r.target_connection_id = dc.id
ORDER BY started_at DESC
LIMIT 20;
```

---

## 2. Trình tự triển khai (Dependencies)

### Phase 1: Stats Services (Ngày 1-2)
```
dashboard.repository.ts
    ↓
stats.service.ts
    ↓
dashboard.service.ts
```

### Phase 2: Alert System (Ngày 3)
```
alert.service.ts
    ↓
activity.service.ts
    ↓
Integration with backup/restore services
```

### Phase 3: API Layer (Ngày 4)
```
dashboard.controller.ts
    ↓
dashboard.routes.ts
    ↓
Cache middleware
```

### Phase 4: Frontend - Charts (Ngày 5-6)
```
LineChart.tsx
BarChart.tsx
PieChart.tsx
    ↓
StorageChart.tsx
StorageByConnection.tsx
```

### Phase 5: Frontend - Dashboard (Ngày 7-8)
```
OverviewCards.tsx
    ↓
RecentActivity.tsx
    ↓
BackupAlerts.tsx
    ↓
DashboardPage.tsx
```

### Phase 6: Testing (Ngày 9)
```
Unit Tests → Integration Tests → E2E Tests
```

---

## 3. Files/Modules sẽ tạo

### Backend Files
```
src/
├── services/
│   ├── dashboard.service.ts            # Main business logic
│   ├── stats.service.ts                # Statistics calculations
│   ├── alert.service.ts                # Alert management
│   └── activity.service.ts             # Recent activity
├── controllers/
│   └── dashboard.controller.ts         # HTTP handlers
├── repositories/
│   └── dashboard.repository.ts         # Database queries
├── cache/
│   └── stats.cache.ts                  # Redis cache for stats
├── routes/
│   └── dashboard.routes.ts            # API routes
├── types/
│   └── dashboard.types.ts             # TypeScript interfaces
└── utils/
    ├── format.utils.ts                 # Format numbers, dates
    └── calculation.utils.ts            # Statistics calculations
```

### Frontend Files
```
src/
├── components/
│   ├── dashboard/
│   │   ├── DashboardPage.tsx
│   │   ├── OverviewCards.tsx
│   │   ├── RecentActivity.tsx
│   │   ├── StorageChart.tsx
│   │   ├── StorageByConnection.tsx
│   │   ├── BackupAlerts.tsx
│   │   ├── FailedBackups.tsx
│   │   └── QuickActions.tsx
│   ├── charts/
│   │   ├── LineChart.tsx
│   │   ├── BarChart.tsx
│   │   └── PieChart.tsx
│   └── ui/
│       ├── Card.tsx
│       ├── Badge.tsx
│       └── Alert.tsx
├── hooks/
│   ├── useDashboard.ts                 # Hook tổng hợp dashboard
│   ├── useStorageStats.ts              # Hook thống kê dung lượng
│   ├── useRecentActivity.ts            # Hook hoạt động gần đây
│   └── useAlerts.ts                    # Hook cảnh báo
├── services/
│   └── dashboard.api.ts               # API calls
└── pages/
    └── dashboard/
        └── index.tsx                   # Trang dashboard
```

### Database Files
```
database/
├── migrations/
│   └── 006_create_alerts_and_views.sql
└── seeds/
    └── 004_default_alert_config.sql
```

---

## 4. Test Plan

### 4.1 Unit Tests

#### stats.service.ts
```typescript
describe('StatsService', () => {
  describe('getOverview', () => {
    it('should return total connections, backups, storage');
    it('should return correct counts');
    it('should handle empty database');
  });

  describe('getStorageByConnection', () => {
    it('should return storage grouped by connection');
    it('should calculate totals correctly');
  });

  describe('getStorageByTime', () => {
    it('should return storage grouped by date');
    it('should filter by date range');
    it('should handle gaps in data');
  });
});
```

#### alert.service.ts
```typescript
describe('AlertService', () => {
  describe('checkBackupsDue', () => {
    it('should create alert for connections without backup');
    it('should not create duplicate alerts');
    it('should respect threshold configuration');
  });

  describe('checkFailedBackups', () => {
    it('should create alert for failed backups');
    it('should include error details');
  });

  describe('dismissAlert', () => {
    it('should mark alert as dismissed');
    it('should throw error for non-existent alert');
  });
});
```

#### dashboard.service.ts
```typescript
describe('DashboardService', () => {
  describe('getDashboardData', () => {
    it('should return all dashboard data');
    it('should use cached data when available');
    it('should refresh cache when stale');
  });

  describe('getRecentActivity', () => {
    it('should return recent backups and restores');
    it('should limit to 20 items');
  });
});
```

### 4.2 Integration Tests

```typescript
describe('Dashboard API', () => {
  describe('GET /api/dashboard/overview', () => {
    it('should return overview statistics');
    it('should include all required fields');
  });

  describe('GET /api/dashboard/storage-stats', () => {
    it('should return storage statistics');
    it('should support date range filter');
  });

  describe('GET /api/dashboard/alerts', () => {
    it('should return unread alerts');
    it('should filter by type');
  });

  describe('PUT /api/dashboard/config', () => {
    it('should update alert configuration');
    it('should validate threshold values');
  });
});
```

### 4.3 E2E Tests

```typescript
describe('Dashboard E2E', () => {
  it('should display overview cards with correct data');
  it('should show recent activity list');
  it('should render storage charts');
  it('should display and dismiss alerts');
  it('should update dashboard in real-time');
  it('should navigate to details from dashboard');
});
```

### 4.4 Performance Tests

```typescript
describe('Dashboard Performance', () => {
  it('should load dashboard within 3 seconds');
  it('should cache stats for 5 minutes');
  it('should handle 1000+ backups in statistics');
});
```

### 4.5 Test Coverage Targets

| File | Target Coverage |
|------|----------------|
| stats.service.ts | 90% |
| alert.service.ts | 90% |
| dashboard.service.ts | 85% |
| dashboard.repository.ts | 85% |
| Frontend components | 70% |
| Chart components | 60% |

---

## 5. Technical Decisions

### 5.1 Backend Framework
- **Chosen:** Express.js 4.x
- **Reason:** Lightweight, flexible, large ecosystem
- **Pattern:** Controller → Service → Repository
- **Validation:** Joi schema validation
- **Error Handling:** Centralized error middleware

### 5.2 Chart Library
- **Library:** Recharts
- **Reason:** React-native, good TypeScript support, responsive
- **Alternative:** Chart.js (if more customization needed)

### 5.2 Caching Strategy
- **Cache Layer:** Redis
- **TTL:** 5 minutes for stats, 1 minute for recent activity
- **Invalidation:** On backup/restore completion or failure

### 5.3 Real-time Updates
- **Method:** Polling every 30 seconds
- **Alternative:** WebSocket (if real-time critical)
- **Reason:** Simpler implementation, sufficient for dashboard

### 5.4 Alert Notification

```typescript
interface AlertNotification {
  type: 'email' | 'in_app';
  enabled: boolean;
  config?: {
    recipients?: string[];
    smtpSettings?: SmtpConfig;
  };
}
```

### 5.5 Dashboard Data Structure

```typescript
interface DashboardData {
  overview: {
    totalConnections: number;
    totalBackups: number;
    totalStorageBytes: number;
    backupsLast24h: number;
    restoresLast24h: number;
    unreadAlerts: number;
  };
  recentActivity: Activity[];
  storageByConnection: StorageByConnection[];
  storageByTime: StorageByTime[];
  alerts: Alert[];
}
```

---

## 6. Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Dashboard load slow | Cache statistics, use materialized views |
| Stats calculation heavy | Pre-calculate, update on events |
| Too many alerts | Aggregate similar alerts, auto-dismiss old |
| Chart rendering performance | Limit data points, use pagination |
| Real-time updates miss events | Polling with timestamp-based queries |
