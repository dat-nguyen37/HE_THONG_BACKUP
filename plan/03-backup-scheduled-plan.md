# Plan 03: Backup tự động theo lịch (Scheduled Backup)

> **Backend Framework:** Express.js - Xem [00-express-architecture.md](./00-express-architecture.md) cho kiến trúc tổng thể.

## 1. Kiến trúc

### 1.1 Components (Frontend)

```
src/
├── components/
│   ├── schedule/
│   │   ├── ScheduleList.tsx            # Danh sách lịch backup
│   │   ├── ScheduleForm.tsx            # Form tạo/sửa lịch
│   │   ├── ScheduleCard.tsx            # Card hiển thị lịch backup
│   │   ├── CronExpressionInput.tsx     # Input cron expression
│   │   ├── ScheduleToggle.tsx          # Bật/tắt lịch backup
│   │   └── ScheduleHistory.tsx         # Lịch sử backup theo lịch
│   └── ui/
│       ├── DateTimePicker.tsx          # Chọn ngày giờ
│       └── Switch.tsx                  # Toggle switch
```

### 1.2 Services (Backend)

```
src/
├── services/
│   ├── schedule.service.ts             # Business logic quản lý lịch
│   ├── cron.service.ts                 # Xử lý cron expression
│   ├── retention.service.ts            # Retention policy
│   └── notification.service.ts         # Gửi thông báo
├── controllers/
│   └── schedule.controller.ts          # Xử lý request/response
├── repositories/
│   └── schedule.repository.ts          # Thao tác database
├── scheduler/
│   ├── scheduler.ts                    # Job scheduler chính
│   └── jobs/
│       └── scheduled-backup.job.ts     # Job backup theo lịch
└── validators/
    └── schedule.validator.ts           # Validate input
```

### 1.3 API Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/schedules` | Lấy danh sách lịch backup |
| GET | `/api/schedules/:id` | Lấy chi tiết lịch backup |
| POST | `/api/schedules` | Tạo lịch backup mới |
| PUT | `/api/schedules/:id` | Cập nhật lịch backup |
| DELETE | `/api/schedules/:id` | Xóa lịch backup |
| PATCH | `/api/schedules/:id/toggle` | Bật/tắt lịch backup |
| GET | `/api/schedules/:id/history` | Lịch sử backup theo lịch |

### 1.4 Database Schema

```sql
-- Bảng lưu lịch backup tự động
CREATE TABLE backup_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    connection_id UUID NOT NULL REFERENCES database_connections(id),
    
    -- Schedule configuration
    name VARCHAR(255) NOT NULL,
    cron_expression VARCHAR(100) NOT NULL,           # VD: "0 2 * * *" (2 giờ sáng hàng ngày)
    timezone VARCHAR(100) DEFAULT 'Asia/Ho_Chi_Minh',
    
    -- Retention policy
    max_backups INTEGER DEFAULT 7 CHECK (max_backups > 0),
    
    -- Status
    is_active BOOLEAN DEFAULT true,
    last_run_at TIMESTAMP WITH TIME ZONE,
    last_run_status VARCHAR(50) CHECK (last_run_status IN ('completed', 'failed', 'skipped')),
    next_run_at TIMESTAMP WITH TIME ZONE,
    
    -- Error handling
    consecutive_failures INTEGER DEFAULT 0,
    last_error_message TEXT,
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(connection_id, name)
);

-- Index cho scheduler query
CREATE INDEX idx_schedules_is_active ON backup_schedules(is_active);
CREATE INDEX idx_schedules_next_run_at ON backup_schedules(next_run_at) WHERE is_active = true;

-- Trigger tự động cập nhật updated_at
CREATE OR REPLACE FUNCTION update_schedules_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_schedules_updated_at
    BEFORE UPDATE ON backup_schedules
    FOR EACH ROW
    EXECUTE FUNCTION update_schedules_updated_at();

-- View lịch sử backup theo lịch
CREATE VIEW scheduled_backup_history AS
SELECT 
    b.id,
    b.connection_id,
    dc.name as connection_name,
    dc.type as database_type,
    bs.name as schedule_name,
    b.status,
    b.started_at,
    b.completed_at,
    b.duration_seconds,
    b.file_size,
    b.compressed_size,
    b.error_message
FROM backups b
JOIN database_connections dc ON b.connection_id = dc.id
LEFT JOIN backup_schedules bs ON b.connection_id = bs.connection_id
WHERE b.type = 'scheduled'
ORDER BY b.started_at DESC;
```

---

## 2. Trình tự triển khai (Dependencies)

### Phase 1: Core Services (Ngày 1-2)
```
cron.service.ts
    ↓
schedule.repository.ts
    ↓
schedule.service.ts
```

### Phase 2: Scheduler Engine (Ngày 3-4)
```
scheduler.ts
    ↓
scheduled-backup.job.ts
    ↓
Integration with backup.service.ts
```

### Phase 3: Retention & Notification (Ngày 5)
```
retention.service.ts
    ↓
notification.service.ts
    ↓
Integration with scheduler
```

### Phase 4: API Layer (Ngày 6)
```
schedule.validator.ts
    ↓
schedule.controller.ts
    ↓
schedule.routes.ts
```

### Phase 5: Frontend (Ngày 7-9)
```
ScheduleCard.tsx
    ↓
ScheduleToggle.tsx
    ↓
CronExpressionInput.tsx
    ↓
ScheduleForm.tsx
    ↓
ScheduleList.tsx
    ↓
ScheduleHistory.tsx
```

### Phase 6: Testing (Ngày 10)
```
Unit Tests → Integration Tests → E2E Tests
```

---

## 3. Files/Modules sẽ tạo

### Backend Files
```
src/
├── services/
│   ├── schedule.service.ts             # Business logic
│   ├── cron.service.ts                 # Cron expression parsing
│   ├── retention.service.ts            # Retention policy enforcement
│   └── notification.service.ts         # Email/in-app notifications
├── controllers/
│   └── schedule.controller.ts          # HTTP handlers
├── repositories/
│   └── schedule.repository.ts          # Database queries
├── scheduler/
│   ├── scheduler.ts                    # Main scheduler engine
│   ├── jobs/
│   │   └── scheduled-backup.job.ts     # Backup job definition
│   └── workers/
│       └── scheduled-backup.worker.ts  # Job worker
├── validators/
│   └── schedule.validator.ts           # Input validation
├── routes/
│   └── schedule.routes.ts             # API routes
├── types/
│   └── schedule.types.ts              # TypeScript interfaces
└── utils/
    ├── cron.utils.ts                   # Cron helpers
    └── timezone.utils.ts               # Timezone helpers
```

### Frontend Files
```
src/
├── components/
│   ├── schedule/
│   │   ├── ScheduleList.tsx
│   │   ├── ScheduleForm.tsx
│   │   ├── ScheduleCard.tsx
│   │   ├── CronExpressionInput.tsx
│   │   ├── ScheduleToggle.tsx
│   │   └── ScheduleHistory.tsx
│   └── ui/
│       ├── DateTimePicker.tsx
│       └── Switch.tsx
├── hooks/
│   ├── useSchedules.ts                 # Hook quản lý schedules
│   ├── useCronExpression.ts            # Hook parse cron
│   └── useScheduleHistory.ts           # Hook lịch sử
├── services/
│   └── schedule.api.ts                 # API calls
└── pages/
    └── schedule/
        ├── index.tsx                   # Danh sách lịch backup
        ├── create.tsx                  # Tạo lịch mới
        └── [id].tsx                    # Chi tiết lịch backup
```

### Database Files
```
database/
├── migrations/
│   └── 003_create_backup_schedules.sql
└── seeds/
    └── 003_sample_schedules.sql
```

---

## 4. Test Plan

### 4.1 Unit Tests

#### cron.service.ts
```typescript
describe('CronService', () => {
  describe('parseCronExpression', () => {
    it('should parse standard 5-field cron expression');
    it('should parse cron with timezone');
    it('should throw error for invalid cron expression');
  });

  describe('getNextRunTime', () => {
    it('should calculate next run time correctly');
    it('should handle timezone differences');
    it('should handle daylight saving time');
  });

  describe('isTimeToRun', () => {
    it('should return true when current time matches cron');
    it('should return false when current time does not match');
  });
});
```

#### schedule.service.ts
```typescript
describe('ScheduleService', () => {
  describe('create', () => {
    it('should create schedule with valid cron expression');
    it('should calculate next_run_at automatically');
    it('should throw error for invalid cron expression');
    it('should throw error for duplicate schedule name');
  });

  describe('update', () => {
    it('should update schedule and recalculate next_run_at');
    it('should validate cron expression on update');
  });

  describe('toggle', () => {
    it('should activate schedule');
    it('should deactivate schedule');
    it('should update next_run_at when activating');
  });

  describe('delete', () => {
    it('should delete schedule');
    it('should not delete if backup is currently running');
  });
});
```

#### retention.service.ts
```typescript
describe('RetentionService', () => {
  describe('enforceRetentionPolicy', () => {
    it('should delete oldest backups when exceeding max_backups');
    it('should keep backups within retention limit');
    it('should not delete currently running backups');
    it('should handle S3 deletion failures gracefully');
  });

  describe('getBackupsToDelete', () => {
    it('should return list of backups to delete');
    it('should return empty list if within limit');
  });
});
```

#### notification.service.ts
```typescript
describe('NotificationService', () => {
  describe('sendBackupFailureNotification', () => {
    it('should send email notification');
    it('should create in-app notification');
    it('should handle email sending failure');
  });

  describe('sendRetentionNotification', () => {
    it('should notify when backups are deleted');
  });
});
```

### 4.2 Integration Tests

```typescript
describe('Schedule API', () => {
  describe('POST /api/schedules', () => {
    it('should create schedule and return 201');
    it('should return 400 for invalid cron expression');
    it('should return 409 for duplicate schedule name');
  });

  describe('PATCH /api/schedules/:id/toggle', () => {
    it('should toggle schedule status');
    it('should return 404 for non-existent schedule');
  });

  describe('Scheduler Integration', () => {
    it('should trigger backup at scheduled time');
    it('should skip if backup already running');
    it('should retry on failure (max 3 attempts)');
  });
});
```

### 4.3 E2E Tests

```typescript
describe('Scheduled Backup E2E', () => {
  it('should create schedule and trigger backup automatically');
  it('should enforce retention policy after multiple backups');
  it('should send notification on backup failure');
  it('should disable schedule after consecutive failures');
  it('should resume schedule after manual enable');
});
```

### 4.4 Test Coverage Targets

| File | Target Coverage |
|------|----------------|
| cron.service.ts | 95% |
| schedule.service.ts | 90% |
| retention.service.ts | 90% |
| notification.service.ts | 85% |
| scheduler.ts | 85% |
| Frontend components | 70% |

---

## 5. Technical Decisions

### 5.1 Backend Framework
- **Chosen:** Express.js 4.x
- **Reason:** Lightweight, flexible, large ecosystem
- **Pattern:** Controller → Service → Repository
- **Validation:** Joi schema validation
- **Error Handling:** Centralized error middleware

### 5.2 Job Scheduler
- **Library:** Agenda.js
- **Reason:** Persistent jobs in MongoDB, supports concurrency, retry logic
- **Alternative:** BullMQ (if using Redis)

### 5.2 Cron Expression Library
- **Library:** `cron-parser`
- **Reason:** Full cron syntax support, timezone handling
- **Timezone:** Default `Asia/Ho_Chi_Minh`, configurable per schedule

### 5.3 Retention Policy Execution
- **Timing:** Run after each scheduled backup completes
- **Strategy:** Delete oldest backups first (FIFO)
- **Safety:** Never delete currently running backups

### 5.4 Notification Channels
```typescript
interface NotificationConfig {
  email: {
    enabled: boolean;
    recipients: string[];
  };
  inApp: {
    enabled: boolean;
  };
}
```

---

## 6. Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Server restart loses schedules | Use persistent job store (Agenda.js + MongoDB) |
| Multiple backups run simultaneously | Use distributed lock (Redis) |
| Cron expression timezone issues | Store timezone with schedule, use cron-parser |
| Retention policy deletes wrong backups | Verify backup status before deletion |
| Notification failures | Queue notifications, retry with backoff |
