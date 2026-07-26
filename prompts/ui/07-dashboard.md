# Prompt: Dashboard Pages

## Overview
Generate dashboard pages for WebBackupManager - overview of system status, storage, recent activity, and alerts.

**Design Style:** Dark theme, professional, data-dense, inspired by Linear/Vercel Dashboard.

---

## Page 1: Main Dashboard

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│ [Sidebar]  │                                                │
│            │  Dashboard                                     │
│            │  Overview of your backup system                │
│            │  ──────────────────────────────────────────    │
│            │                                                │
│            │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐│
│            │  │ Databases│ │ Backups │ │ Storage │ │ Alerts  ││
│            │  │    5     │ │   124   │ │ 15.5 GB │ │    3    ││
│            │  │ Active   │ │ Total   │ │ Used    │ │ Unread  ││
│            │  └─────────┘ └─────────┘ └─────────┘ └─────────┘│
│            │                                                │
│            │  ┌─────────────────────┐ ┌─────────────────────┐│
│            │  │                     │ │                     ││
│            │  │ Storage Over Time   │ │ Recent Activity     ││
│            │  │ (Line Chart)        │ │                     ││
│            │  │                     │ │ ✓ Backup prod_db    ││
│            │  │                     │ │   2 hours ago       ││
│            │  │                     │ │                     ││
│            │  │                     │ │ ✗ Backup staging    ││
│            │  │                     │ │   5 hours ago       ││
│            │  │                     │ │                     ││
│            │  └─────────────────────┘ └─────────────────────┘│
│            │                                                │
│            │  ┌─────────────────────────────────────────────┐│
│            │  │                                             ││
│            │  │ Alerts & Warnings                          ││
│            │  │                                             ││
│            │  └─────────────────────────────────────────────┘│
│            │                                                │
└────────────┴────────────────────────────────────────────────┘
```

### Visual Specifications

#### Stats Cards Row
- **Grid:** 4 columns, equal width
- **Gap:** 24px

**Each Card:**
- **Background:** `#181818`
- **Border:** `1px solid #2e2e2e`
- **Border radius:** 8px
- **Padding:** 24px

**Card Content:**
```
┌─────────────────────────────────────┐
│ 📊                    [Icon]        │
│                                     │
│ Databases                           │
│                                     │
│ 5                                   │
│                                     │
│ Active connections                  │
└─────────────────────────────────────┘
```

- **Icon:** 20px, color `#3b82f6`, background `#1a2a3a` rounded
- **Label:** 12px, uppercase, color `#71717a`
- **Value:** 32px, font-bold, color `#fafafa`
- **Description:** 12px, color `#a1a1aa`

**Card Variants:**

| Card | Icon | Value Color | Change |
|------|------|-------------|--------|
| Databases | Database | `#fafafa` | "+1 this week" green |
| Backups | HardDrive | `#fafafa` | "+12 today" green |
| Storage | Cloud | `#fafafa` | "78% used" yellow |
| Alerts | Bell | `#fafafa` if 0, `#ef4444` if > 0 | "3 unread" red |

#### Storage Chart Section
- **Container:** 60% width
- **Background:** `#181818`
- **Border:** `1px solid #2e2e2e`
- **Border radius:** 8px
- **Padding:** 24px

**Chart Header:**
- **Title:** "Storage Over Time", 16px, font-semibold, `#fafafa`
- **Time filter:** 7d, 30d, 90d buttons
- **Selected:** bg `#252525`
- **Unselected:** text `#71717a`

**Line Chart:**
- **Line color:** `#3b82f6`
- **Fill:** `rgba(59, 130, 246, 0.1)`
- **Grid lines:** `#2e2e2e`
- **Axis labels:** 11px, color `#71717a`
- **Data points:** 4px circles, `#3b82f6`
- **Tooltip:** bg `#252525`, border `#3b82f6`

#### Recent Activity Section
- **Container:** 40% width
- **Background:** `#181818`
- **Border:** `1px solid #2e2e2e`
- **Border radius:** 8px
- **Padding:** 24px

**Activity List:**
```
┌─────────────────────────────────────────────┐
│ Recent Activity           [View All →]     │
│ ─────────────────────────────────────────── │
│                                             │
│ ✓  Backup completed                         │
│    prod_db • 2 hours ago                    │
│                                             │
│ ✗  Backup failed                            │
│    staging • 5 hours ago                    │
│    Error: Connection timeout                │
│                                             │
│ 🔄  Restore completed                       │
│    analytics • Yesterday                    │
│                                             │
│ ✓  Backup completed                         │
│    prod_db • Yesterday                      │
│                                             │
└─────────────────────────────────────────────┘
```

**Each Activity Item:**
- **Icon:** 16px
  - Success: CheckCircle, `#22c55e`
  - Failed: XCircle, `#ef4444`
  - Restore: RotateCcw, `#3b82f6`
- **Title:** 14px, font-medium, `#fafafa`
- **Subtitle:** 13px, color `#a1a1aa`
- **Time:** 12px, color `#71717a`
- **Padding:** 12px 0
- **Border bottom:** `1px solid #2e2e2e`
- **Hover:** bg `#1a1a1a`

### States to Generate

#### 1. Default State (with data)
- All 4 stat cards with values
- Line chart with 30-day data
- 5-8 recent activities
- 2-3 alerts

#### 2. Empty State (new system)
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Welcome to WebBackupManager! 👋                           │
│                                                             │
│  Get started by adding your first database connection.      │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │  Step 1: Add Database Connection                    │   │
│  │  Step 2: Create Your First Backup                   │   │
│  │  Step 3: Set Up Automated Backups                   │   │
│  │                                                     │   │
│  │  [Get Started →]                                    │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

#### 3. Loading State
- Skeleton for stat cards (4 placeholders)
- Skeleton for chart area
- Skeleton for activity list (5 placeholder rows)

#### 4. Error State
```
┌─────────────────────────────────────────────────────────────┐
│  ⚠️ Unable to load dashboard data                          │
│                                                             │
│  Some data may be outdated. Please refresh the page.        │
│                                                             │
│  [Retry]                                                    │
└─────────────────────────────────────────────────────────────┘
```

---

## Page 2: Alerts Panel

### Layout (Sidebar or Modal)
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Alerts & Notifications                    [Mark All Read] │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ⚠️ Warning                                          │   │
│  │                                                     │   │
│  │ staging database has not been backed up in 7 days   │   │
│  │                                                     │   │
│  │ Last backup: January 8, 2024                        │   │
│  │                                                     │   │
│  │ [Backup Now]  [Dismiss]                             │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ✗ Error                                             │   │
│  │                                                     │   │
│  │ Backup failed for prod_db                           │   │
│  │                                                     │   │
│  │ Error: Connection timeout                           │   │
│  │ Time: 5 hours ago                                   │   │
│  │                                                     │   │
│  │ [View Details]  [Retry]  [Dismiss]                  │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ ℹ️ Info                                              │   │
│  │                                                     │   │
│  │ Storage usage at 78%                                │   │
│  │                                                     │   │
│  │ Consider enabling retention policy to auto-delete   │   │
│  │ old backups.                                        │   │
│  │                                                     │   │
│  │ [View Storage]  [Dismiss]                           │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

#### Alert Cards
- **Width:** 100%
- **Border radius:** 8px
- **Padding:** 16px
- **Margin bottom:** 12px

**Alert Types:**
| Type | Background | Border | Icon | Icon Color |
|------|------------|--------|------|------------|
| Error | `#2a0f0f` | `1px solid #5c1a1a` | XCircle | `#ef4444` |
| Warning | `#2a1f0f` | `1px solid #5c4a1a` | AlertTriangle | `#f59e0b` |
| Info | `#0f1a2a` | `1px solid #1a3a5c` | Info | `#3b82f6` |

**Alert Content:**
- **Title:** 14px, font-semibold, `#fafafa`
- **Message:** 14px, color `#a1a1aa`
- **Time:** 12px, color `#71717a`

**Alert Actions:**
- **Primary:** Small button, relevant color
- **Dismiss:** Ghost button, text `#71717a`

---

## Page 3: Quick Actions Panel

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Quick Actions                                             │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │  [▶ Manual Backup]                                  │   │
│  │  Create an immediate backup                         │   │
│  │                                                     │   │
│  │  [+ Add Connection]                                 │   │
│  │  Connect a new database                             │   │
│  │                                                     │   │
│  │  [📅 Create Schedule]                               │   │
│  │  Set up automated backups                           │   │
│  │                                                     │   │
│  │  [📁 View Files]                                    │   │
│  │  Browse backup files                                │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

**Each Action:**
- **Background:** `#181818`
- **Border:** `1px solid #2e2e2e`
- **Border radius:** 8px
- **Padding:** 16px
- **Hover:** border `#3b82f6`, bg `#1a1a2e`

**Icon:** 24px, left aligned
**Title:** 14px, font-medium, `#fafafa`
**Description:** 13px, color `#71717a`

---

## Component Specs

### Stat Card Component

```tsx
interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  description: string;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  alert?: boolean;
}
```

### Activity Item Component

```tsx
interface ActivityItemProps {
  type: 'backup_success' | 'backup_failed' | 'restore_success' | 'restore_failed';
  title: string;
  database: string;
  time: string;
  error?: string;
}
```

### Alert Component

```tsx
interface AlertProps {
  type: 'error' | 'warning' | 'info';
  title: string;
  message: string;
  time: string;
  actions: Array<{
    label: string;
    variant: 'primary' | 'ghost';
    onClick: () => void;
  }>;
}
```

---

## Chart Specifications

### Line Chart (Storage Over Time)

**Data Structure:**
```typescript
interface ChartDataPoint {
  date: string; // "2024-01-15"
  storage: number; // bytes
  backups: number; // count
}
```

**Visual Specs:**
- **Width:** 100%
- **Height:** 300px
- **Padding:** 20px
- **Line:** 2px, smooth curve
- **Area fill:** Gradient from `rgba(59, 130, 246, 0.2)` to `rgba(59, 130, 246, 0)`
- **X-axis:** Date labels (every 7 days)
- **Y-axis:** Storage size (auto-format: KB, MB, GB)
- **Grid:** Horizontal lines, `#2e2e2e`
- **Tooltip:** Show date + exact value

### Pie Chart (Storage by Database) - Optional

**Data Structure:**
```typescript
interface PieDataPoint {
  name: string; // "prod_db"
  value: number; // bytes
  color: string; // "#336791"
}
```

**Visual Specs:**
- **Size:** 200px diameter
- **Colors:** Based on database type
- **Labels:** Database name + percentage
- **Legend:** Below chart

---

## Responsive Behavior

### Mobile (< 768px)
- Stats cards: 2x2 grid
- Charts: Full width, stacked
- Activity: Below charts

### Tablet (768px - 1024px)
- Stats cards: 2x2 grid
- Charts: Side by side (50/50)

### Desktop (> 1024px)
- Stats cards: 4 columns
- Charts: 60/40 split
- Sidebar: 260px

---

## Real-time Updates

### Polling Strategy
- **Stats:** Every 30 seconds
- **Activity:** Every 30 seconds
- **Alerts:** Every 60 seconds

### Update Indicators
- **New activity:** Brief highlight animation (yellow flash)
- **Updated stats:** Smooth number transition
- **New alert:** Toast notification + badge increment

---

## Empty States

### No Data Yet
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                      📊                                     │
│                                                             │
│           Welcome to WebBackupManager                       │
│                                                             │
│     Start by connecting to your first database              │
│                                                             │
│              [+ Add Connection]                             │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### No Recent Activity
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                      🕐                                     │
│                                                             │
│           No recent activity                                │
│                                                             │
│     Activity will appear here once you start                │
│     creating backups or restores.                           │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### No Alerts
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                      ✓                                      │
│                                                             │
│           All clear!                                        │
│                                                             │
│     No alerts or warnings at this time.                     │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```
