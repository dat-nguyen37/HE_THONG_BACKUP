# Prompt: Restore Pages

## Overview
Generate restore pages for WebBackupManager - restore databases from backups with safety confirmations and progress tracking.

**Design Style:** Dark theme, professional, data-dense, inspired by Linear/Vercel Dashboard.

**⚠️ HIGH RISK FEATURE** - Extra confirmation steps required.

---

## Page 1: Restore Form Page

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Restore Database                                           │
│  Restore a database from a backup file                      │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │  Step 1: Select Backup                              │   │
│  │  ──────────────────────                             │   │
│  │                                                     │   │
│  │  Backup File *                                      │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ prod_db_2024-01-15_14-30.dump.gz      ▼    │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ ℹ️ Backup Details                           │   │   │
│  │  │                                             │   │   │
│  │  │ Source: prod_db (PostgreSQL)                 │   │   │
│  │  │ Created: Jan 15, 2024 at 2:30 PM            │   │   │
│  │  │ Size: 245 MB                                │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  Step 2: Select Target Database                     │   │
│  │  ────────────────────────────────                   │   │
│  │                                                     │   │
│  │  Target Database *                                  │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ 🐘 Production Database                ▼    │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ ℹ️ Target Details                           │   │   │
│  │  │                                             │   │   │
│  │  │ Database: prod_db                            │   │   │
│  │  │ Host: 10.0.1.50:5432                        │   │   │
│  │  │ Current Size: 2.4 GB                         │   │   │
│  │  │                                             │   │   │
│  │  │ ⚠️ Warning: This will overwrite existing    │   │   │
│  │  │    data in the target database               │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  [Continue to Confirmation →]                       │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

#### Step Indicator
- **Step 1 (current):** Circle `#3b82f6`, text "1"
- **Step 2 (upcoming):** Circle `#2e2e2e`, text "2"
- **Step 3 (upcoming):** Circle `#2e2e2e`, text "3"
- **Line between:** 2px, color `#2e2e2e` (completed: `#3b82f6`)

#### Warning Box
- **Background:** `#2a1f0f`
- **Border:** `1px solid #5c4a1a`
- **Border radius:** 6px
- **Padding:** 16px
- **Icon:** AlertTriangle, 20px, color `#f59e0b`
- **Text:** 14px, color `#fcd34d`

#### Info Box
- **Background:** `#111111`
- **Border:** `1px solid #2e2e2e`
- **Border radius:** 6px
- **Padding:** 16px

### States to Generate

#### 1. Default State
- Step 1 active
- Backup selector empty
- Target selector disabled

#### 2. Backup Selected
- Backup details visible
- Target selector enabled

#### 3. Both Selected
- Both details visible
- Warning message visible
- Continue button enabled

#### 4. Type Mismatch Error
```
┌─────────────────────────────────────────────────────────────┐
│ ✗ Cannot restore                                          │
│                                                           │
│ The backup file is from a PostgreSQL database, but the    │
│ selected target is a MySQL database. You can only restore │
│ backups to the same database type.                        │
│                                                           │
└─────────────────────────────────────────────────────────────┘
```
- Background: `#2a0f0f`
- Border: `#5c1a1a`
- Icon: XCircle, color `#ef4444`

---

## Page 2: Confirmation Page (Step 2)

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Restore Database - Confirmation                           │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │  Step 1 ✓  ─────────  Step 2 ●  ─────────  Step 3  │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  ⚠️ Confirm Restore Operation                       │   │
│  │                                                     │   │
│  │  You are about to restore:                          │   │
│  │                                                     │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ From: prod_db_2024-01-15_14-30.dump.gz      │   │   │
│  │  │ To:   Production Database (prod_db)          │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  Safety Measures                                    │   │
│  │  ────────────────                                   │   │
│  │                                                     │   │
│  │  ✓ A safety snapshot will be created automatically  │   │
│  │    before restoring. This allows you to undo if     │   │
│  │    something goes wrong.                            │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  Type the database name to confirm:                 │   │
│  │                                                     │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ Type "prod_db" to confirm...                │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  [← Back]                           [Start Restore] │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

#### Confirmation Box
- **Background:** `#2a1f0f`
- **Border:** `2px solid #f59e0b`
- **Border radius:** 8px
- **Padding:** 24px

#### Safety Measures Section
- **Icon:** Shield, 20px, color `#22c55e`
- **Text:** 14px, color `#a1a1aa`
- **Background:** `#0f2a1a`
- **Border:** `1px solid #1a5c3a`

#### Confirmation Input
- **Placeholder:** "Type `{database_name}` to confirm..."
- **Border color:** 
  - Default: `#2e2e2e`
  - Typing: `#f59e0b`
  - Correct: `#22c55e`
  - Wrong: `#ef4444`

#### Start Restore Button
- **Disabled (default):** bg `#52525b`, cursor not-allowed
- **Enabled (confirmed):** bg `#ef4444`, hover `#dc2626`
- **Text:** "Start Restore"
- **Icon:** AlertTriangle

### States to Generate

#### 1. Default State
- Confirmation input empty
- Start button disabled

#### 2. Typing State
- Input border: yellow
- "prod_" typed
- Button still disabled

#### 3. Confirmed State
- Input border: green
- "prod_db" typed correctly
- Button enabled, red color

#### 4. Wrong Input State
- Input border: red
- "wrong_name" typed
- Error: "Database name does not match"

---

## Page 3: Restore Progress Page

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Restore in Progress                                       │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │  Restoring: prod_db_2024-01-15_14-30.dump.gz       │   │
│  │  Target: Production Database (prod_db)              │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  Status: ● Creating safety snapshot...              │   │
│  │                                                     │   │
│  │  Progress                                           │   │
│  │  ████████████░░░░░░░░░░░░░░░░░░░░░░░░  35%        │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  Stages:                                            │   │
│  │  ✓ Download backup        Completed   45s           │   │
│  │  ✓ Decompress file        Completed   12s           │   │
│  │  ● Create safety snapshot In Progress...            │   │
│  │  ○ Restore database       Pending                    │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  ⚠️ Do not close this page during restore           │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

#### Progress Card
- Same styling as backup progress
- **Warning banner:** Yellow, at bottom

#### Stage Icons
- Same as backup progress stages

### States to Generate

#### 1. Downloading (15%)
- Status: "Downloading backup from S3..."
- Download stage active

#### 2. Decompressing (30%)
- Status: "Decompressing backup file..."
- Download completed, decompress active

#### 3. Creating Safety Snapshot (60%)
- Status: "Creating safety snapshot of target database..."
- Download + decompress completed
- Safety snapshot active

#### 4. Restoring (85%)
- Status: "Restoring database..."
- All previous completed
- Restore active

---

## Page 4: Restore Completed

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Restore Completed ✓                                       │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │                    ✓                                │   │
│  │              Restore Successful                     │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  Restore Details                                    │   │
│  │  ────────────────                                   │   │
│  │  Source File     prod_db_2024-01-15_14-30.dump.gz   │   │
│  │  Target Database Production Database (prod_db)      │   │
│  │  Started         2024-01-15 15:30:00                │   │
│  │  Completed       2024-01-15 15:38:45                │   │
│  │  Duration        8m 45s                             │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  🛡️ Safety Snapshot Created                         │   │
│  │  ──────────────────────────                         │   │
│  │  A safety snapshot was created before restore:      │   │
│  │                                                     │   │
│  │  File: prod_db_safety_snapshot_2024-01-15.dump.gz   │   │
│  │  Size: 2.4 GB                                       │   │
│  │                                                     │   │
│  │  You can use this snapshot to undo the restore if   │   │
│  │  needed.                                            │   │
│  │                                                     │   │
│  │  [View Safety Snapshot]                             │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  [View Restore History]  [Go to Dashboard]          │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

#### Success State
- Same as backup completed
- **Safety snapshot card:** Special highlight

#### Safety Snapshot Card
- **Background:** `#0f2a1a`
- **Border:** `1px solid #1a5c3a`
- **Icon:** Shield, 24px, color `#22c55e`

---

## Page 5: Restore Failed

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Restore Failed ✗                                          │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │                    ✗                                │   │
│  │              Restore Failed                         │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  ⚠️ Error Details                                   │   │
│  │  ────────────────                                   │   │
│  │  Stage: Restoring database                          │   │
│  │                                                     │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ pg_restore: error: could not execute query: │   │   │
│  │  │ ERROR: relation "users" already exists       │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  🛡️ Safety Snapshot Available                       │   │
│  │  ──────────────────────────                         │   │
│  │  A safety snapshot was created before the restore   │   │
│  │  attempt. You can restore from this snapshot to     │   │
│  │  revert any changes.                                │   │
│  │                                                     │   │
│  │  [Restore from Safety Snapshot]                     │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  [View Logs]  [Retry Restore]  [Go to Dashboard]    │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

#### Safety Snapshot Action
- **Button style:** Primary with shield icon
- **Text:** "Restore from Safety Snapshot"

---

## Page 6: Restore History

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Restore History                                           │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ [Filter: All Statuses ▼]  [Date Range]  [Search]   │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Date/Time    Source File        Target    Status    │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │ Jan 15 15:30 prod_db_2024-01.. prod_db  ✓ Completed│   │
│  │ Jan 14 10:15 prod_db_2024-01.. staging  ✗ Failed   │   │
│  │ Jan 12 09:00 staging_2024-01.. staging  ✓ Completed│   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Component Specs

### Step Indicator Component
```
  ① ─────── ② ─────── ③
Select    Confirm   Complete
Backup    Restore

Active: Circle #3b82f6, text white
Completed: Circle #22c55e, checkmark
Upcoming: Circle #2e2e2e, text #71717a
Line completed: #22c55e
Line upcoming: #2e2e2e
```

### Confirmation Input States
```
Empty:     border #2e2e2e, placeholder gray
Typing:    border #f59e0b, text white
Correct:   border #22c55e, bg #0f2a1a
Wrong:     border #ef4444, bg #2a0f0f
```

### Safety Shield Icon
- **Size:** 24px
- **Color:** `#22c55e`
- **Background circle:** `#0f2a1a`

---

## Responsive Behavior

### Mobile (< 768px)
- Steps stack vertically
- Confirmation input full width
- Buttons full width

### Desktop (> 1024px)
- Steps horizontal
- Max-width 720px, centered
