# Email Notification Module - Process Log

## Trạng thái hiện tại
- **Module:** Email Notification
- **Bắt đầu:** 2026-08-09
- **Trạng thái:** Done

---

## Log

[2026-08-09T10:00:00] - Plan created - done - Tạo plan/07-email-notification-plan.md
[2026-08-09T10:05:00] - Database Models - done - Tạo EmailConfig, EmailRecipient, NotificationPreference models
[2026-08-09T10:10:00] - Email Types - done - Tạo email.types.ts
[2026-08-09T10:15:00] - Email Service - done - nodemailer integration
[2026-08-09T10:20:00] - Email Config Service - done - CRUD SMTP config
[2026-08-09T10:25:00] - Email Recipient Service - done - CRUD recipients
[2026-08-09T10:30:00] - Notification Service - done - template + send logic
[2026-08-09T10:35:00] - Email Templates - done - HTML templates (4 types)
[2026-08-09T10:40:00] - API Layer - done - routes, controller, validator
[2026-08-09T10:45:00] - Integration - done - backup/restore/scheduler services
[2026-08-09T10:50:00] - Frontend - done - SettingsPage.tsx (3 tabs)
[2026-08-09T10:55:00] - DECISIONS.md - done - Ghi quyết định quan trọng
[2026-08-09T11:00:00] - Build verify - pending

---

## Files Created/Modified

### Backend Files
```
backend/src/
├── database/models/
│   ├── EmailConfig.ts              # SMTP config model
│   ├── EmailRecipient.ts           # Recipients model
│   ├── NotificationPreference.ts   # Notification prefs model
│   └── index.ts                    # Updated exports
├── services/
│   ├── email.service.ts            # Nodemailer integration
│   ├── email-config.service.ts     # CRUD SMTP config
│   ├── email-recipient.service.ts  # CRUD recipients
│   └── notification.service.ts     # Notification logic + templates
├── controllers/
│   └── email.controller.ts         # HTTP handlers
├── routes/
│   └── email.routes.ts             # API routes
├── validators/
│   └── email.validator.ts          # Joi validation
├── types/
│   └── email.types.ts              # TypeScript interfaces
└── index.ts                        # Added email routes
```

### Frontend Files
```
frontend/src/
├── services/
│   └── settingsApi.ts              # API calls
├── pages/
│   └── SettingsPage.tsx            # Settings UI (3 tabs)
├── components/
│   └── DashboardLayout.tsx         # Added Settings link
└── App.tsx                         # Added /settings route
```

### Integration Points
```
backend/src/services/
├── backup.service.ts               # Added notification calls
├── restore.service.ts              # Added notification calls
└── scheduler.service.ts            # Added notification calls
```

---

## API Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| GET | /api/settings/email | Lấy SMTP config |
| PUT | /api/settings/email | Cập nhật SMTP config |
| DELETE | /api/settings/email | Xóa SMTP config |
| POST | /api/settings/email/test | Gửi email test |
| GET | /api/settings/recipients | Danh sách người nhận |
| POST | /api/settings/recipients | Thêm người nhận |
| PUT | /api/settings/recipients/:id | Cập nhật người nhận |
| PATCH | /api/settings/recipients/:id/toggle | Bật/tắt |
| DELETE | /api/settings/recipients/:id | Xóa người nhận |
| GET | /api/settings/notifications | Lấy tùy chọn |
| PUT | /api/settings/notifications | Cập nhật tùy chọn |

---

## Frontend Route
- `/settings` - SettingsPage (4 tabs: SMTP, Recipients, Notifications, Security)

---

## React Query Integration + Component Split - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Refactor SettingsPage dùng React Query, tách 4 tab components

### Changes:
- Tạo custom hooks: `useEmailConfig`, `useRecipients`, `useNotificationPreferences`, `useTwoFactorStatus`, `useUpdateEmailConfig`, `useTestEmail`, `useCreateRecipient`, `useUpdateRecipient`, `useToggleRecipient`, `useDeleteRecipient`, `useUpdateNotificationPreferences`
- Tách components: `SmtpTab`, `RecipientsTab`, `NotificationsTab`, `SecurityTab`, `RecipientFormModal`, `SettingsSkeleton`
- SettingsPage giảm từ ~1040 dòng xuống ~70 dòng
- Mỗi tab tự manage state riêng, không còn useState chồng chéo

### Files Created:
- `frontend/src/modules/settings/hooks/useSettings.ts` - React Query hooks
- `frontend/src/modules/settings/components/SmtpTab.tsx` - SMTP config tab
- `frontend/src/modules/settings/components/RecipientsTab.tsx` - Recipients tab
- `frontend/src/modules/settings/components/NotificationsTab.tsx` - Notifications tab
- `frontend/src/modules/settings/components/SecurityTab.tsx` - 2FA security tab
- `frontend/src/modules/settings/components/RecipientFormModal.tsx` - Add/edit recipient modal
- `frontend/src/modules/settings/components/SettingsSkeleton.tsx` - Loading skeleton

### Files Modified:
- `frontend/src/modules/settings/pages/SettingsPage.tsx` - Refactored (~70 dòng)

---

## Email Repository Extraction - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Tách DB queries từ email services ra repositories

### Changes:
- Tạo `email-config.repository.ts` - EmailConfig queries
- Tạo `email-recipient.repository.ts` - EmailRecipient queries
- Tạo `notification.repository.ts` - NotificationPreference queries
- Refactor `email-config.service.ts` - Dùng repository
- Refactor `email-recipient.service.ts` - Dùng repository
- Refactor `notification.service.ts` - Dùng repository

### Files Created:
- `backend/src/modules/email/repositories/email-config.repository.ts`
- `backend/src/modules/email/repositories/email-recipient.repository.ts`
- `backend/src/modules/email/repositories/notification.repository.ts`

### Files Modified:
- `backend/src/modules/email/services/email-config.service.ts` - Dùng repository
- `backend/src/modules/email/services/email-recipient.service.ts` - Dùng repository
- `backend/src/modules/email/services/notification.service.ts` - Dùng repository

---

## Alert Repository Extraction - Added 2026-08-24

- **Trạng thái:** Done
- **Mô tả:** Tách DB queries từ alert.service.ts ra repository

### Changes:
- Tạo `alert.repository.ts` - Alert, Backup, Connection queries
- Refactor `alert.service.ts` - Dùng alertRepository thay vì import models trực tiếp

### Files Created:
- `backend/src/modules/alert/repositories/alert.repository.ts`

### Files Modified:
- `backend/src/modules/alert/services/alert.service.ts` - Dùng repository

## Vá mass-assignment route email - Added 2026-10-21

**Trạng thái:** done

**Changes**
- [2026-10-21T00:00:00+07:00] - Route email/2FA/restore - done - bỏ `{ assign: false }` (tuỳ chọn cũng bỏ khỏi `validateBody`). Trước đây `PUT /settings/email` (`{ ...dto }`) và `PUT /settings/recipients/:id` ghi nguyên body gốc vào model — gửi kèm `userId`/`createdBy`/`smtpPasswordEncrypted`/`isVerified` là ghi được. Đã đối chiếu: mọi trường frontend gửi đều có trong schema
- [2026-10-21T00:00:00+07:00] - Kiểm tra - done - tạo/sửa người nhận tạm kèm `isVerified`, `createdBy` → bị bỏ; cập nhật thông báo 200; thiếu trường ở gửi thử email / 2FA verify / tạo khôi phục → 400. (Không đụng cấu hình SMTP thật)

**Files Created/Modified**
- backend: `middlewares/validate.middleware.ts`, `modules/{email,auth,restore}/routes/*.routes.ts`

## Giới hạn email/giờ + thông báo lịch bị lỡ - Added 2026-10-21

**Trạng thái:** done

**Changes**
- [2026-10-21T00:00:00+07:00] - maxEmailsPerHour - done - `takeEmailQuota` trong `notification.service.ts`: đếm theo user, cửa sổ trượt 1 giờ, tính theo sự kiện (1 thông báo gửi nhiều người = 1). Vượt mức → bỏ qua + log; email được gửi kế tiếp chèn dòng "Đã bỏ qua N thông báo…". Trong bộ nhớ (khởi động lại thì đếm lại). Cảnh báo trong ứng dụng không bị giới hạn
- [2026-10-21T00:00:00+07:00] - notifyOnScheduleMissed - done - `NotificationType` thêm `schedule_missed`; scheduler: lịch đến hạn mà trễ > 5 phút so với `nextRunAt` → `notifyScheduleMissed` (fire-and-forget) rồi chạy bù như cũ. Người nhận: ai đang bật "Sao lưu thất bại" (bảng người nhận chưa có cột riêng). Template mới escape HTML, giờ theo Asia/Ho_Chi_Minh
- [2026-10-21T00:00:00+07:00] - UI - done - công tắc "Lịch chạy bị lỡ" trong thẻ Loại thông báo; ô "Tối đa email thông báo mỗi giờ" (1–100) trong thẻ "Ngưỡng & giới hạn" (đổi tên từ "Cảnh báo tự động")
- [2026-10-21T00:00:00+07:00] - Kiểm tra - done - test với service giả (không gửi email thật): quota/cửa sổ trượt, lọc người nhận, escape template, tắt công tắc, 4 thông báo với giới hạn 2 → gửi 2 + email sau ghi "bỏ qua 2", scheduler chỉ báo lịch trễ > 5 phút — 9/9
- [2026-10-21T00:00:00+07:00] - Escape template cũ - done - 4 template sao lưu/khôi phục bọc mọi `${data.*}` bằng `escapeHtml` (23 chỗ; tiêu đề email là text thuần nên giữ). Test: tên kết nối `<img onerror>`, lỗi `</p><script>` → bị escape ở cả 4 template

**Files Created/Modified**
- backend: `modules/email/{services/notification.service,services/email-recipient.service,types/email.types}.ts`, `modules/backup/services/scheduler.service.ts`
- frontend: `modules/settings/components/{NotificationsTab,AutoAlertsCard}.tsx`
