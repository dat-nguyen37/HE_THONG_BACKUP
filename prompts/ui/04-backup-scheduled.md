# Prompt: Scheduled Backup Pages

## Overview
Generate scheduled backup management pages for WebBackupManager - create, manage, and monitor automated backup schedules.

**Design Style:** Dark theme, professional, data-dense, inspired by Linear/Vercel Dashboard.

---

## Page 1: Schedule List Page

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│ [Sidebar]  │                                                │
│            │  Backup Schedules              [+ Add Schedule]│
│            │  Manage automated backup schedules             │
│            │  ──────────────────────────────────────────    │
│            │                                                │
│            │  ┌─────────────────────────────────────────┐  │
│            │  │ Name         Database    Schedule  Status│  │
│            │  ├─────────────────────────────────────────┤  │
│            │  │ Daily Prod   prod_db     0 2 * * *  ● On│  │
│            │  │ Weekly All   all_db      0 3 * * 0  ● On│  │
│            │  │ Staging      staging     0 4 * * *  ○ Off│  │
│            │  └─────────────────────────────────────────┘  │
│            │                                                │
│            │  ┌─────────────────────────────────────────┐  │
│            │  │                                         │  │
│            │  │  Upcoming Scheduled Backups             │  │
│            │  │  ──────────────────────────             │  │
│            │  │                                         │  │
│            │  │  🕐 In 2 hours: Daily Prod (prod_db)   │  │
│            │  │  🕐 In 5 hours: Weekly All (all_db)    │  │
│            │  │  🕐 Tomorrow 4:00: Staging              │  │
│            │  │                                         │  │
│            │  └─────────────────────────────────────────┘  │
│            │                                                │
└────────────┴────────────────────────────────────────────────┘
```

### Visual Specifications

#### Schedule Table
- **Header:** Same as connection list
- **Columns:**
  - Name (200px)
  - Database (150px)
  - Schedule/Cron (150px)
  - Status (100px)
  - Last Run (150px)
  - Actions (100px)

- **Cron Display:**
  - Show human-readable: "Daily at 2:00 AM"
  - Tooltip: Full cron expression "0 2 * * *"

- **Toggle Switch:**
  - Off: bg `#252525`, circle `#71717a`
  - On: bg `#3b82f6`, circle `#ffffff`
  - Size: 44px x 24px

#### Upcoming Backups Card
- **Background:** `#181818`
- **Border:** `1px solid #2e2e2e`
- **Icon:** Clock, 16px, color `#3b82f6`
- **Text:** 14px, color `#a1a1aa`
- **Schedule name:** 14px, color `#fafafa`, font-medium

### States to Generate

#### 1. Default State (with schedules)
- Table with 3-5 schedules
- Mix of active/inactive
- Upcoming backups card visible

#### 2. Empty State
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                      ┌─────────┐                           │
│                      │  📅    │                           │
│                      └─────────┘                           │
│                                                             │
│                No backup schedules                          │
│                                                             │
│          Create your first schedule to automate             │
│          your database backups.                             │
│                                                             │
│                  [+ Add Schedule]                           │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Page 2: Add/Edit Schedule Form

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  ← Back    Create Backup Schedule                          │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │  Schedule Details                                   │   │
│  │  ─────────────────                                  │   │
│  │                                                     │   │
│  │  Schedule Name *                                    │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ e.g., Daily Production Backup               │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  Database *                                         │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ 🐘 Production Database                ▼    │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  Schedule                                           │   │
│  │  ────────                                           │   │
│  │                                                     │   │
│  │  Frequency                                          │   │
│  │  ┌────────┐ ┌────────┐ ┌────────┐                 │   │
│  │  │ Daily  │ │ Weekly │ │ Custom │                 │   │
│  │  └────────┘ └────────┘ └────────┘                 │   │
│  │                                                     │   │
│  │  Time *                                             │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ 02:00 AM                              ▼    │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  Next run: Tomorrow at 02:00 AM                     │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  Retention Policy                                   │   │
│  │  ─────────────────                                  │   │
│  │                                                     │   │
│  │  Keep last * backups                                │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ 7                                         ▲▼│   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  Older backups will be automatically deleted        │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  Notifications                                      │   │
│  │  ─────────────                                      │   │
│  │                                                     │   │
│  │  ☑ Send email on backup failure                     │   │
│  │  ☑ Send email on backup success                     │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                    [Cancel] [Save]  │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

#### Frequency Selector
- **Button group:** 3 buttons side by side
- **Selected:** bg `#3b82f6`, text white
- **Unselected:** bg `#181818`, text `#a1a1aa`, border `1px solid #2e2e2e`
- **Border radius:** 6px (first: left rounded, last: right rounded)

#### Time Picker
- **Input type:** Time
- **Same styling as text input
- **12-hour format with AM/PM

#### Number Input (Retention)
- **Stepper buttons:** Up/Down arrows
- **Min:** 1
- **Max:** 365
- **Default:** 7

#### Checkbox
- **Custom styled:**
  - Unchecked: border `#2e2e2e`, bg transparent
  - Checked: bg `#3b82f6`, checkmark white
- **Label:** 14px, color `#a1a1aa`

### States to Generate

#### 1. Default State
- Empty form
- Frequency: Daily selected
- Time: 02:00 AM
- Retention: 7

#### 2. Filled State
- All fields filled
- Next run time calculated

#### 3. Custom Cron Mode
```
│  Cron Expression *                                  │
│  ┌─────────────────────────────────────────────┐   │
│  │ 0 2 * * *                                   │   │
│  └─────────────────────────────────────────────┘   │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │ ℹ️ Cron Format: minute hour day month weekday│   │
│  │ Examples:                                    │   │
│  │ • 0 2 * * * - Daily at 2 AM                 │   │
│  │ • 0 3 * * 0 - Weekly on Sunday at 3 AM      │   │
│  │ • 0 */6 * * * - Every 6 hours               │   │
│  └─────────────────────────────────────────────┘   │
```

---

## Page 3: Schedule Detail Page

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  ← Back    Daily Production Backup      [Edit] [Delete]    │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────┐ ┌─────────────────────┐          │
│  │ Schedule Info       │ │ Statistics          │          │
│  │ ──────────────────  │ │ ──────────          │          │
│  │                     │ │                     │          │
│  │ Database: prod_db   │ │ Total Runs: 45      │          │
│  │ Schedule: Daily 2AM │ │ Successful: 43      │          │
│  │ Status: ● Active    │ │ Failed: 2           │          │
│  │ Created: 2024-01-01 │ │ Avg Duration: 5m    │          │
│  │                     │ │                     │          │
│  │ Retention: 7 days   │ │ Last Run: 2h ago    │          │
│  │                     │ │ Next Run: In 22h    │          │
│  │                     │ │                     │          │
│  └─────────────────────┘ └─────────────────────┘          │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │  Recent Runs                                        │   │
│  │  ────────────                                       │   │
│  │                                                     │   │
│  │  2024-01-15 02:00  ✓ Completed  5m 23s  245 MB     │   │
│  │  2024-01-14 02:00  ✓ Completed  5m 18s  243 MB     │   │
│  │  2024-01-13 02:00  ✗ Failed     2m 10s  -          │   │
│  │  2024-01-12 02:00  ✓ Completed  5m 30s  241 MB     │   │
│  │                                                     │   │
│  │  [View All]                                         │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

#### Info Cards
- Same as connection detail cards
- **Statistics card:** Highlight numbers
  - Total Runs: 24px, font-bold, `#fafafa`
  - Success rate: Green percentage
  - Failed: Red if > 0

#### Recent Runs Table
- Compact rows (padding: 10px 16px)
- Status icon + text
- Duration in monospace
- Size in human-readable format

---

## Page 4: Schedule History Page

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  ← Back    Schedule History                                │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ [Filter: All Statuses ▼]  [Date Range]  [Search]   │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ Date/Time    Database    Status      Duration  Size │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │ Jan 15 02:00 prod_db    ✓ Completed  5m 23s   245MB│   │
│  │ Jan 14 02:00 prod_db    ✓ Completed  5m 18s   243MB│   │
│  │ Jan 13 02:00 prod_db    ✗ Failed     2m 10s   -    │   │
│  │ Jan 12 02:00 prod_db    ✓ Completed  5m 30s   241MB│   │
│  │ Jan 11 02:00 prod_db    ✓ Completed  5m 15s   240MB│   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Showing 1-20 of 45 runs                                   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Filters
- **Status dropdown:** All, Completed, Failed, Running
- **Date range:** Date picker (from - to)
- **Search:** By database name

---

## Component Specs

### Cron Human-Readable Converter

| Cron | Display |
|------|---------|
| `0 2 * * *` | Daily at 2:00 AM |
| `0 3 * * 0` | Weekly on Sunday at 3:00 AM |
| `0 */6 * * *` | Every 6 hours |
| `30 1 * * 1-5` | Weekdays at 1:30 AM |

### Toggle Switch Component
```css
/* Off state */
.toggle-off {
  background: #252525;
  border-radius: 12px;
  width: 44px;
  height: 24px;
}
.toggle-off::after {
  background: #71717a;
  width: 18px;
  height: 18px;
  border-radius: 50%;
}

/* On state */
.toggle-on {
  background: #3b82f6;
}
.toggle-on::after {
  background: #ffffff;
  transform: translateX(20px);
}
```

### Success Rate Badge
```
┌──────────────────┐
│ 96% Success Rate │  bg: #0f2a1a, text: #22c55e
└──────────────────┘

┌──────────────────┐
│ 78% Success Rate │  bg: #2a2a0f, text: #f59e0b
└──────────────────┘

┌──────────────────┐
│ 50% Success Rate │  bg: #2a0f0f, text: #ef4444
└──────────────────┘
```

---

## Responsive Behavior

### Mobile (< 768px)
- Schedule list becomes cards
- Form fields stack vertically
- History table horizontal scroll

### Desktop (> 1024px)
- Full table view
- 2-column info cards
