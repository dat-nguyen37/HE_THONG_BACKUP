# Prompt: Manual Backup Pages

## Overview
Generate manual backup pages for WebBackupManager - trigger immediate backups with real-time progress tracking.

**Design Style:** Dark theme, professional, data-dense, inspired by Linear/Vercel Dashboard.

---

## Page 1: Manual Backup Page

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│ [Sidebar]  │                                                │
│            │  Manual Backup                                 │
│            │  Create an immediate backup of your database   │
│            │  ──────────────────────────────────────────    │
│            │                                                │
│            │  ┌─────────────────────────────────────────┐  │
│            │  │                                         │  │
│            │  │  Select Database *                      │  │
│            │  │  ┌─────────────────────────────────┐    │  │
│            │  │  │ 🐘 Production Database    ▼    │    │  │
│            │  │  │    PostgreSQL • 10.0.1.50       │    │  │
│            │  │  └─────────────────────────────────┘    │  │
│            │  │                                         │  │
│            │  │  Database Info                          │  │
│            │  │  ──────────────                         │  │
│            │  │  Type: PostgreSQL                       │  │
│            │  │  Host: 10.0.1.50:5432                   │  │
│            │  │  Database: prod_db                      │  │
│            │  │  Current Size: 2.4 GB                   │  │
│            │  │                                         │  │
│            │  │  ─────────────────────────────────────  │  │
│            │  │                                         │  │
│            │  │  [▶ Start Backup]                       │  │
│            │  │                                         │  │
│            │  └─────────────────────────────────────────┘  │
│            │                                                │
│            │  ┌─────────────────────────────────────────┐  │
│            │  │                                         │  │
│            │  │  Recent Manual Backups                  │  │
│            │  │  ──────────────────────                 │  │
│            │  │                                         │  │
│            │  │  2024-01-15 14:30  prod_db  ✓ 245 MB   │  │
│            │  │  2024-01-15 10:15  staging  ✓ 120 MB   │  │
│            │  │  2024-01-14 16:45  prod_db  ✗ Failed   │  │
│            │  │                                         │  │
│            │  └─────────────────────────────────────────┘  │
│            │                                                │
└────────────┴────────────────────────────────────────────────┘
```

### Visual Specifications

#### Database Selector
- **Dropdown trigger:**
  - Background: `#181818`
  - Border: `1px solid #2e2e2e`
  - Border radius: 6px
  - Padding: 12px 16px
  - Shows: Icon + Name + Type badge

- **Dropdown menu:**
  - Background: `#181818`
  - Border: `1px solid #2e2e2e`
  - Shadow: `0 10px 25px -5px rgb(0 0 0 / 0.3)`
  - Max height: 240px, scrollable
  - Each option:
    - Padding: 12px 16px
    - Hover: bg `#252525`
    - Shows: Type icon, Name, Host:Port

#### Database Info Card
- **Background:** `#111111`
- **Border radius:** 6px
- **Padding:** 16px
- **Grid:** 2 columns
- **Label:** 12px, color `#71717a`, uppercase
- **Value:** 14px, color `#fafafa`

#### Start Backup Button
- **Background:** `#3b82f6`
- **Icon:** Play (16px)
- **Text:** "Start Backup"
- **Size:** Large (48px height)
- **Full width:** Yes
- **Hover:** `#2563eb`

### States to Generate

#### 1. Default State
- Database selector empty (placeholder shown)
- Info card hidden
- Start button disabled (opacity 50%)

#### 2. Database Selected
- Database selected in dropdown
- Info card visible with details
- Start button enabled

#### 3. Confirmation Dialog
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                    ⚠️ Confirm Backup                        │
│                                                             │
│  You are about to backup:                                   │
│                                                             │
│  Database: Production Database (prod_db)                    │
│  Type: PostgreSQL                                           │
│  Host: 10.0.1.50:5432                                       │
│  Size: 2.4 GB                                               │
│                                                             │
│  This will create a compressed backup and upload it         │
│  to S3 storage.                                             │
│                                                             │
│                          [Cancel]  [Confirm Backup]         │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Page 2: Backup Progress Page

### Layout (In-Progress)
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  ← Back    Backup in Progress                              │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │  🐘 Production Database (prod_db)                   │   │
│  │  PostgreSQL • 10.0.1.50:5432                        │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  Status: ● Dumping data...                          │   │
│  │                                                     │   │
│  │  Progress                                           │   │
│  │  ████████████████░░░░░░░░░░░░░░░░░░░░  45%        │   │
│  │                                                     │   │
│  │  Current Stage: Dumping PostgreSQL database         │   │
│  │  Elapsed Time: 2m 34s                               │   │
│  │  Estimated Remaining: ~3m                           │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  Stages:                                            │   │
│  │  ✓ Dump data           Completed   45s              │   │
│  │  ● Compress file       In Progress...              │   │
│  │  ○ Upload to S3        Pending                      │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  [Cancel Backup]                                    │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

#### Progress Card
- **Background:** `#181818`
- **Border:** `1px solid #2e2e2e`
- **Border radius:** 8px
- **Padding:** 32px

#### Database Header
- **Icon:** 24px (PostgreSQL elephant)
- **Name:** 20px, font-semibold, color `#fafafa`
- **Details:** 14px, color `#71717a`

#### Status Indicator
- **Dot:** 8px circle, animated pulse
- **Text:** 14px, font-medium
- **Colors:**
  - Dumping: `#3b82f6` (blue)
  - Compressing: `#f59e0b` (yellow)
  - Uploading: `#06b6d4` (cyan)

#### Progress Bar
- **Height:** 8px
- **Background:** `#252525`
- **Fill:** Gradient from `#3b82f6` to `#60a5fa`
- **Border radius:** 4px
- **Animation:** Smooth width transition
- **Percentage text:** 14px, font-medium, color `#fafafa`

#### Stage List
- **Each stage:**
  - Padding: 12px 0
  - Border bottom: `1px solid #2e2e2e`
  - Icon: 20px
  - Text: 14px
  - Time: 14px, color `#71717a`

- **Stage Icons:**
  - Completed: CheckCircle, color `#22c55e`
  - In Progress: Spinner (animated), color `#3b82f6`
  - Pending: Circle, color `#52525b`

#### Cancel Button
- **Style:** Ghost/Danger
- **Text:** "Cancel Backup"
- **Color:** `#ef4444`
- **Hover:** bg `#2a0f0f`

### States to Generate

#### 1. Dumping Stage (45%)
- Status: "Dumping data..."
- Progress: 45%
- Current stage: Dump
- Next stages: Pending

#### 2. Compressing Stage (70%)
- Status: "Compressing file..."
- Progress: 70%
- Dump: Completed
- Current stage: Compress

#### 3. Uploading Stage (90%)
- Status: "Uploading to S3..."
- Progress: 90%
- Dump: Completed
- Compress: Completed
- Current stage: Upload

---

## Page 3: Backup Completed

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  ← Back    Backup Completed ✓                              │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │                    ✓                                │   │
│  │              Backup Successful                      │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  Database        Production Database (prod_db)      │   │
│  │  Type            PostgreSQL                         │   │
│  │  Started         2024-01-15 14:30:00                │   │
│  │  Completed       2024-01-15 14:35:23                │   │
│  │  Duration        5m 23s                             │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  File Details                                       │   │
│  │  ─────────────                                      │   │
│  │  Filename        prod_db_2024-01-15_14-30.dump.gz   │   │
│  │  Original Size   2.4 GB                             │   │
│  │  Compressed      680 MB                             │   │
│  │  Compression     72% reduction                      │   │
│  │  S3 Location     s3://backups/postgresql/prod_db/   │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  [Download Backup]  [View in File Manager]          │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

#### Success State
- **Large checkmark:** 64px, color `#22c55e`, circle background `#0f2a1a`
- **Title:** 24px, font-bold, color `#22c55e`

#### Details Grid
- **Layout:** 2 columns (label + value)
- **Label:** 14px, color `#71717a`
- **Value:** 14px, color `#fafafa`, font-medium
- **Row padding:** 10px 0
- **Border bottom:** `1px solid #2e2e2e`

#### Action Buttons
- **Download:** Primary button, icon Download
- **View in File Manager:** Ghost button, icon ExternalLink

---

## Page 4: Backup Failed

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  ← Back    Backup Failed ✗                                 │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │                    ✗                                │   │
│  │              Backup Failed                          │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  Database        Production Database (prod_db)      │   │
│  │  Type            PostgreSQL                         │   │
│  │  Started         2024-01-15 14:30:00                │   │
│  │  Failed At       2024-01-15 14:32:15                │   │
│  │  Duration        2m 15s                             │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  ⚠️ Error Details                                   │   │
│  │  ────────────────                                   │   │
│  │  Stage: Dumping database                            │   │
│  │                                                     │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ pg_dump: error: connection to server at     │   │   │
│  │  │ "10.0.1.50", port 5432 failed: timeout      │   │   │
│  │  │                                             │   │   │
│  │  │ could not connect to server: Connection     │   │   │
│  │  │ timed out                                   │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  Suggested Actions:                                 │   │
│  │  • Check if the database server is reachable        │   │
│  │  • Verify connection credentials                    │   │
│  │  • Check firewall settings                          │   │
│  │                                                     │   │
│  │  [Retry Backup]  [Test Connection]                  │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

#### Error State
- **Large X icon:** 64px, color `#ef4444`, circle background `#2a0f0f`
- **Title:** 24px, font-bold, color `#ef4444`

#### Error Details Box
- **Background:** `#1a0f0f`
- **Border:** `1px solid #5c1a1a`
- **Border radius:** 6px
- **Padding:** 16px
- **Text:** 13px, font-mono, color `#fca5a5`
- **Max height:** 200px, scrollable

#### Suggested Actions
- **List style:** Bullet points
- **Text:** 14px, color `#a1a1aa`

#### Action Buttons
- **Retry:** Primary button, icon RefreshCw
- **Test Connection:** Ghost button, icon Plug

---

## Component Specs

### Backup Status Badge
```
┌─────────────────────┐
│ ● In Progress       │  bg: #1a2a3a, text: #3b82f6
│ ✓ Completed         │  bg: #0f2a1a, text: #22c55e
│ ✗ Failed            │  bg: #2a0f0f, text: #ef4444
│ ○ Pending           │  bg: #1a1a1a, text: #71717a
└─────────────────────┘
```

### Stage Progress Indicator
```
  ✓ ─────── ● ─────── ○
Dump      Compress    Upload
(45s)     (In Progress) (Pending)
```

- Line: 2px, color `#2e2e2e`
- Line active: 2px, color `#22c55e`
- Circle: 12px
- Circle completed: `#22c55e` with checkmark
- Circle active: `#3b82f6` with spinner
- Circle pending: `#52525b`

---

## Responsive Behavior

### Mobile (< 768px)
- Progress card full width
- Details stack vertically
- Buttons full width

### Desktop (> 1024px)
- Progress card max-width 720px, centered
- 2-column details grid
