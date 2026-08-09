# Plan 07: Email Notification Module

> **Backend Framework:** Express.js - Xem [00-express-architecture.md](./00-express-architecture.md) cho kiến trúc tổng thể.

## 1. Kiến trúc

### 1.1 Components (Frontend)

```
src/
├── components/
│   ├── settings/
│   │   ├── EmailSettingsPage.tsx        # Trang cấu hình email (tabs)
│   │   ├── SmtpForm.tsx                 # Form cấu hình SMTP (người gửi)
│   │   ├── RecipientList.tsx            # Danh sách người nhận email
│   │   ├── RecipientForm.tsx            # Form thêm/sửa người nhận
│   │   ├── NotificationPreferences.tsx  # Tùy chọn thông báo (gửi khi nào)
│   │   └── TestEmailButton.tsx          # Nút gửi email test
│   └── ui/
│       ├── Input.tsx                    # Input component
│       ├── Select.tsx                   # Select component
│       └── Switch.tsx                   # Toggle switch
```

### 1.2 Services (Backend)

```
src/
├── services/
│   ├── email.service.ts                 # Gửi email qua SMTP
│   ├── email-config.service.ts          # Quản lý SMTP config (người gửi)
│   ├── email-recipient.service.ts       # Quản lý danh sách người nhận
│   └── notification.service.ts          # Logic thông báo + templates
├── controllers/
│   └── email.controller.ts             # Xử lý request/response
├── validators/
│   └── email.validator.ts              # Validate input
└── templates/
    ├── backup-success.html             # Template email thành công
    ├── backup-failure.html             # Template email thất bại
    └── restore-notification.html       # Template email restore
```

### 1.3 API Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | `/api/settings/email` | Lấy cấu hình SMTP |
| PUT | `/api/settings/email` | Cập nhật cấu hình SMTP |
| POST | `/api/settings/email/test` | Gửi email test |
| GET | `/api/settings/recipients` | Danh sách người nhận |
| POST | `/api/settings/recipients` | Thêm người nhận mới |
| PUT | `/api/settings/recipients/:id` | Cập nhật người nhận |
| DELETE | `/api/settings/recipients/:id` | Xóa người nhận |
| PATCH | `/api/settings/recipients/:id/toggle` | Bật/tắt người nhận |
| GET | `/api/settings/notifications` | Lấy tùy chọn thông báo |
| PUT | `/api/settings/notifications` | Cập nhật tùy chọn thông báo |

### 1.4 Database Schema

```sql
-- Bảng cấu hình email (SMTP) - NGƯỜI GỬI
CREATE TABLE email_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- SMTP Settings
    smtp_host VARCHAR(255) NOT NULL,
    smtp_port INTEGER NOT NULL DEFAULT 587,
    smtp_secure BOOLEAN DEFAULT false,        -- true for 465, false for 587
    smtp_user VARCHAR(255) NOT NULL,
    smtp_password_encrypted TEXT NOT NULL,     -- Encrypted password
    smtp_from_email VARCHAR(255) NOT NULL,
    smtp_from_name VARCHAR(255) DEFAULT 'WebBackupManager',

    -- Status
    is_active BOOLEAN DEFAULT true,
    last_tested_at TIMESTAMP WITH TIME ZONE,
    last_test_status VARCHAR(50),             -- 'success' or 'failed'
    last_test_error TEXT,

    -- Metadata
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Bảng danh sách người nhận email - NGƯỜI NHẬN
CREATE TABLE email_recipients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Recipient info
    email VARCHAR(255) NOT NULL,
    name VARCHAR(255),                        -- Tên hiển thị (optional)

    -- Notification preferences per recipient
    notify_on_backup_success BOOLEAN DEFAULT true,
    notify_on_backup_failure BOOLEAN DEFAULT true,
    notify_on_restore_success BOOLEAN DEFAULT true,
    notify_on_restore_failure BOOLEAN DEFAULT true,

    -- Status
    is_active BOOLEAN DEFAULT true,
    is_verified BOOLEAN DEFAULT false,        -- Đã xác minh email chưa
    verified_at TIMESTAMP WITH TIME ZONE,

    -- Metadata
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    -- Unique per user
    UNIQUE(created_by, email)
);

-- Bảng tùy chọn thông báo chung
CREATE TABLE notification_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Global notification settings
    notify_on_backup_success BOOLEAN DEFAULT true,
    notify_on_backup_failure BOOLEAN DEFAULT true,
    notify_on_restore_success BOOLEAN DEFAULT true,
    notify_on_restore_failure BOOLEAN DEFAULT true,
    notify_on_schedule_missed BOOLEAN DEFAULT false,

    -- Rate limiting
    max_emails_per_hour INTEGER DEFAULT 10,

    -- Metadata
    created_by UUID NOT NULL REFERENCES users(id) UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index
CREATE INDEX idx_email_configs_created_by ON email_configs(created_by);
CREATE INDEX idx_email_recipients_created_by ON email_recipients(created_by);
CREATE INDEX idx_email_recipients_email ON email_recipients(email);
CREATE INDEX idx_notification_prefs_created_by ON notification_preferences(created_by);

-- Trigger tự động cập nhật updated_at
CREATE OR REPLACE FUNCTION update_email_config_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_email_config_updated_at
    BEFORE UPDATE ON email_configs
    FOR EACH ROW
    EXECUTE FUNCTION update_email_config_updated_at();

CREATE TRIGGER trigger_email_recipients_updated_at
    BEFORE UPDATE ON email_recipients
    FOR EACH ROW
    EXECUTE FUNCTION update_email_config_updated_at();

CREATE TRIGGER trigger_notification_prefs_updated_at
    BEFORE UPDATE ON notification_preferences
    FOR EACH ROW
    EXECUTE FUNCTION update_email_config_updated_at();
```

---

## 2. Trình tự triển khai (Dependencies)

### Phase 1: Core Email Service (Ngày 1-2)
```
email.service.ts (nodemailer)
    ↓
email-config.service.ts (CRUD config)
    ↓
notification.service.ts (template + send)
```

### Phase 2: Email Templates (Ngày 3)
```
backup-success.html
    ↓
backup-failure.html
    ↓
restore-notification.html
```

### Phase 3: API Layer (Ngày 4)
```
email.validator.ts
    ↓
email.controller.ts
    ↓
email.routes.ts
```

### Phase 4: Frontend Settings (Ngày 5-6)
```
SmtpForm.tsx
    ↓
NotificationPreferences.tsx
    ↓
TestEmailButton.tsx
    ↓
EmailSettingsPage.tsx
```

### Phase 5: Integration (Ngày 7)
```
backup.service.ts → notification.service.ts
    ↓
restore.service.ts → notification.service.ts
    ↓
scheduler.service.ts → notification.service.ts
```

### Phase 6: Testing (Ngày 8)
```
Unit Tests → Integration Tests → Manual Testing
```

---

## 3. Files/Modules sẽ tạo

### Backend Files
```
src/
├── services/
│   ├── email.service.ts                 # Gửi email qua SMTP
│   ├── email-config.service.ts          # CRUD SMTP config
│   ├── email-recipient.service.ts       # CRUD người nhận
│   └── notification.service.ts          # Logic thông báo + templates
├── controllers/
│   └── email.controller.ts             # HTTP handlers
├── validators/
│   └── email.validator.ts              # Joi validation schemas
├── routes/
│   └── email.routes.ts                 # API routes
├── types/
│   └── email.types.ts                  # TypeScript interfaces
├── templates/
│   ├── backup-success.html             # Email template
│   ├── backup-failure.html
│   └── restore-notification.html
└── database/
    └── models/
        ├── EmailConfig.ts              # Sequelize model
        ├── EmailRecipient.ts           # Sequelize model
        └── NotificationPreference.ts   # Sequelize model
```

### Frontend Files
```
src/
├── components/
│   └── settings/
│       ├── EmailSettingsPage.tsx        # Main settings page (3 tabs)
│       ├── SmtpForm.tsx                 # SMTP configuration form
│       ├── RecipientList.tsx            # Danh sách người nhận
│       ├── RecipientForm.tsx            # Form thêm/sửa người nhận
│       ├── NotificationPreferences.tsx  # Notification toggles
│       └── TestEmailButton.tsx          # Test email button
├── services/
│   └── settingsApi.ts                  # API calls
└── pages/
    └── SettingsPage.tsx                # Settings page wrapper
```

---

## 4. Test Plan

### 4.1 Unit Tests

#### email.service.ts
```typescript
describe('EmailService', () => {
  describe('sendEmail', () => {
    it('should send email with valid config');
    it('should throw error for invalid SMTP config');
    it('should handle connection timeout');
    it('should retry on transient failures');
  });

  describe('sendTestEmail', () => {
    it('should send test email and update config status');
    it('should update last_test_status to success');
    it('should update last_test_status to failed with error');
  });
});
```

#### notification.service.ts
```typescript
describe('NotificationService', () => {
  describe('notifyBackupSuccess', () => {
    it('should send email when enabled');
    it('should not send when disabled');
    it('should include backup details in email');
  });

  describe('notifyBackupFailure', () => {
    it('should send email with error details');
    it('should include error message and stack');
  });

  describe('notifyRestoreSuccess', () => {
    it('should send email when enabled');
  });

  describe('notifyRestoreFailure', () => {
    it('should send email with error details');
  });
});
```

#### email-config.service.ts
```typescript
describe('EmailConfigService', () => {
  describe('create', () => {
    it('should create email config');
    it('should encrypt SMTP password');
    it('should throw for duplicate config');
  });

  describe('update', () => {
    it('should update email config');
    it('should re-encrypt password if changed');
  });

  describe('getByUserId', () => {
    it('should return config for user');
    it('should return null if not exists');
  });
});
```

### 4.2 Integration Tests

```typescript
describe('Email Settings API', () => {
  describe('PUT /api/settings/email', () => {
    it('should create or update email config');
    it('should return 400 for invalid SMTP port');
    it('should encrypt password before storage');
  });

  describe('POST /api/settings/email/test', () => {
    it('should send test email');
    it('should return success status');
    it('should return error if SMTP not configured');
  });

  describe('GET /api/settings/notifications', () => {
    it('should return notification preferences');
  });
});
```

### 4.3 Manual Testing

```typescript
describe('Email Notification E2E', () => {
  it('should configure SMTP and send test email');
  it('should receive email on backup success');
  it('should receive email on backup failure with error');
  it('should receive email on restore success');
  it('should not send email when notification disabled');
});
```

---

## 5. Technical Decisions

### 5.1 Email Library
- **Chosen:** Nodemailer
- **Reason:** Most popular, well-maintained, supports all SMTP providers
- **Alternative:** SendGrid, Mailgun (if needed later)

### 5.2 Password Encryption
- **Method:** AES-256-GCM (same as connection passwords)
- **Reuse:** encryption.service.ts from existing codebase

### 5.3 Email Templates
- **Format:** HTML with inline CSS
- **Approach:** Template literals with placeholders
- **Styling:** Simple, professional, mobile-friendly

### 5.4 Notification Flow

```
Backup/Restore Complete
        ↓
notification.service.ts
        ↓
Check notification_preferences (is globally enabled?)
        ↓
Get all active email_recipients for this user
        ↓
Filter by recipient's individual preferences
  (e.g., recipient A wants failure only, recipient B wants all)
        ↓
Get email_configs (SMTP settings) for user
        ↓
Render template with data
        ↓
Loop through filtered recipients:
  email.service.ts → Send to each recipient via SMTP
        ↓
Log success/failure for each recipient
```

### 5.5 Email Template Data

```typescript
interface BackupSuccessEmailData {
  connectionName: string;
  databaseType: string;
  databaseName: string;
  backupType: 'manual' | 'scheduled';
  filename: string;
  fileSize: string;      // Formatted: "1.5 MB"
  duration: string;      // Formatted: "2m 30s"
  completedAt: string;   // Formatted date
}

interface BackupFailureEmailData {
  connectionName: string;
  databaseType: string;
  databaseName: string;
  backupType: 'manual' | 'scheduled';
  errorMessage: string;
  failedAt: string;
}
```

---

## 6. Frontend UI Structure

### EmailSettingsPage Layout (3 Tabs)

```
┌─────────────────────────────────────────────────────────────┐
│  Email Settings                                        [Save]│
├─────────────────────────────────────────────────────────────┤
│  [SMTP Config]  [Recipients]  [Notification Prefs]          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Tab 1: SMTP Config (Người gửi)                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ SMTP Host: [smtp.gmail.com                    ]     │   │
│  │ SMTP Port: [587]  Secure: [ ]                      │   │
│  │ Username:  [admin@gmail.com                    ]     │   │
│  │ Password:  [••••••••••]                             │   │
│  │ From Email:[admin@gmail.com                    ]     │   │
│  │ From Name: [WebBackupManager                  ]     │   │
│  │                                                     │   │
│  │ [Test Email]  Status: ✅ Last test: 2 min ago       │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Tab 2: Recipients (Người nhận)                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ + Add Recipient                                     │   │
│  │ ┌───────────────────────────────────────────────┐  │   │
│  │ │ Name         │ Email              │ Actions   │  │   │
│  │ ├───────────────────────────────────────────────┤  │   │
│  │ │ Admin        │ admin@gmail.com    │ ✏️ 🗑️     │  │   │
│  │ │ Dev Team     │ dev@company.com    │ ✏️ 🗑️     │  │   │
│  │ │ [ ] Disabled │ ops@company.com    │ ✏️ 🗑️     │  │   │
│  │ └───────────────────────────────────────────────┘  │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Tab 3: Notification Preferences (Tùy chọn)                │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Global Settings:                                     │   │
│  │   [✅] Backup Success                                │   │
│  │   [✅] Backup Failure                                │   │
│  │   [✅] Restore Success                               │   │
│  │   [✅] Restore Failure                               │   │
│  │   [ ] Schedule Missed                                │   │
│  │                                                      │   │
│  │ Rate Limiting:                                       │   │
│  │   Max emails per hour: [10]                          │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 7. Risk Mitigation

| Risk | Mitigation |
|------|------------|
| SMTP password leaked | Encrypt with AES-256-GCM, never log |
| Email sending blocks backup | Send emails async (fire-and-forget) |
| Invalid SMTP config | Test email before saving, validate on create |
| Email delivery failures | Log failures, don't block backup/restore |
| Too many emails | Rate limiting per user (max 10/hour) |
| No recipients configured | Skip sending, log warning |
| Recipient email invalid | Validate email format on create |

---

## 8. Environment Variables

```env
# Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
SMTP_FROM_EMAIL=your_email@gmail.com
SMTP_FROM_NAME=WebBackupManager
```

---

## 9. Integration Points

### 8.1 Backup Service Integration
```typescript
// backend/src/services/backup.service.ts
// After backup completes or fails:

// Success:
await notificationService.notifyBackupSuccess(backup, user);

// Failure:
await notificationService.notifyBackupFailure(backup, user, error);
```

### 8.2 Restore Service Integration
```typescript
// backend/src/services/restore.service.ts
// After restore completes or fails:

// Success:
await notificationService.notifyRestoreSuccess(restore, user);

// Failure:
await notificationService.notifyRestoreFailure(restore, user, error);
```

### 8.3 Scheduler Integration
```typescript
// backend/src/services/scheduler.service.ts
// After scheduled backup completes or fails:

// Same as backup service integration
```

### 8.4 Recipient Resolution Flow
```typescript
// backend/src/services/notification.service.ts

async notifyBackupSuccess(backup: Backup, user: User) {
  // 1. Check global preference
  const prefs = await notificationPreferenceService.getByUserId(user.id);
  if (!prefs.notify_on_backup_success) return;

  // 2. Get all active recipients
  const recipients = await emailRecipientService.getAllActive(user.id);

  // 3. Filter by individual recipient preference
  const filteredRecipients = recipients.filter(
    r => r.notify_on_backup_success
  );

  // 4. Get SMTP config
  const smtpConfig = await emailConfigService.getByUserId(user.id);
  if (!smtpConfig || !smtpConfig.isActive) return;

  // 5. Send to each recipient
  for (const recipient of filteredRecipients) {
    await emailService.sendEmail({
      to: recipient.email,
      subject: `✅ Backup Success: ${backup.connectionName}`,
      html: renderTemplate('backup-success', { backup, recipient }),
      smtpConfig,
    });
  }
}
```
