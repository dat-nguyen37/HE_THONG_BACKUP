# Prompt: S3 File Management Pages

## Overview
Generate S3 file management pages for WebBackupManager - browse, download, delete backup files with storage statistics.

**Design Style:** Dark theme, professional, data-dense, inspired by Linear/Vercel Dashboard.

---

## Page 1: File List Page

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│ [Sidebar]  │                                                │
│            │  Backup Files                                  │
│            │  Manage your backup files on S3                │
│            │  ──────────────────────────────────────────    │
│            │                                                │
│            │  ┌─────────────────────────────────────────┐  │
│            │  │ Total: 45 files │ 15.5 GB used          │  │
│            │  └─────────────────────────────────────────┘  │
│            │                                                │
│            │  ┌─────────────────────────────────────────┐  │
│            │  │ [🔍 Search files...]  [Filter ▼] [Date] │  │
│            │  └─────────────────────────────────────────┘  │
│            │                                                │
│            │  ┌─────────────────────────────────────────┐  │
│            │  │ Name              Database   Date   Size│  │
│            │  ├─────────────────────────────────────────┤  │
│            │  │ prod_db_2024-01-15  🐘 prod   Today 245M│  │
│            │  │ prod_db_2024-01-14  🐘 prod   Yest  243M│  │
│            │  │ staging_2024-01-15  🐘 stag   Today 120M│  │
│            │  │ analytics_2024-01-13 🍃 anal  2d ago 1.2G│  │
│            │  └─────────────────────────────────────────┘  │
│            │                                                │
│            │  Showing 1-20 of 45 files                      │
│            │                                                │
└────────────┴────────────────────────────────────────────────┘
```

### Visual Specifications

#### Storage Summary Bar
- **Background:** `#181818`
- **Border:** `1px solid #2e2e2e`
- **Border radius:** 8px
- **Padding:** 16px
- **Text:** 14px
  - Total files: font-medium, `#fafafa`
  - Separator: `#52525b`
  - Total size: font-medium, `#fafafa`

#### Search & Filter Bar
- **Layout:** Flex row, gap 12px
- **Search input:** Flex 1
- **Filter buttons:** Secondary style

#### File Table
- **Columns:**
  - Name (300px) - File name with icon
  - Database (150px) - Type icon + name
  - Created (150px) - Relative time
  - Size (100px) - Right aligned
  - Actions (120px) - Download, Delete buttons

- **File Name Cell:**
  - Icon: File (16px), color `#71717a`
  - Text: 14px, color `#fafafa`
  - Hover: Underline, cursor pointer

- **Database Cell:**
  - Type icon (16px)
  - Name: 14px, color `#a1a1aa`

- **Size Cell:**
  - Text: 14px, font-mono, color `#fafafa`
  - Right aligned

- **Relative Time:**
  - "Today", "Yesterday", "2 days ago", "Jan 13"
  - Tooltip: Full timestamp

### States to Generate

#### 1. Default State (with files)
- Table with 5-10 files
- Mix of databases and dates
- Different file sizes

#### 2. Empty State
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                      ┌─────────┐                           │
│                      │  📁    │                           │
│                      └─────────┘                           │
│                                                             │
│                No backup files yet                          │
│                                                             │
│          Create your first backup to see files here         │
│                                                             │
│                  [Go to Backup]                             │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

#### 3. Filtered State (no results)
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                      ┌─────────┐                           │
│                      │  🔍    │                           │
│                      └─────────┘                           │
│                                                             │
│                No files match your filters                  │
│                                                             │
│          Try adjusting your search or filter criteria       │
│                                                             │
│                  [Clear Filters]                            │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Page 2: File Detail Page

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  ← Back    prod_db_2024-01-15_14-30.dump.gz                │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │  📄 prod_db_2024-01-15_14-30.dump.gz                │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  File Information                                   │   │
│  │  ─────────────────                                  │   │
│  │  Database        Production Database (prod_db)      │   │
│  │  Type            PostgreSQL                         │   │
│  │  Created         January 15, 2024 at 2:30 PM       │   │
│  │  Size            245 MB (256,901,120 bytes)         │   │
│  │                                                     │   │
│  │  S3 Location                                        │   │
│  │  ─────────────                                      │   │
│  │  Bucket          webbackupmanager-backups            │   │
│  │  Key             postgresql/prod_db/prod_db_2024...  │   │
│  │  Region          us-east-1                           │   │
│  │                                                     │   │
│  │  ───────────────────────────────────────────────    │   │
│  │                                                     │   │
│  │  [⬇ Download]  [🗑 Delete]  [🔄 Restore from this] │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

#### File Icon
- **Size:** 48px
- **Icon:** FileArchive or Database
- **Color:** `#3b82f6`
- **Background:** `#1a2a3a`

#### Info Grid
- **Layout:** 2 columns (label: value)
- **Label:** 14px, color `#71717a`
- **Value:** 14px, color `#fafafa`
- **Row spacing:** 12px

#### S3 Location Box
- **Background:** `#111111`
- **Border radius:** 6px
- **Padding:** 16px
- **Text:** 13px, font-mono, color `#a1a1aa`

#### Action Buttons
- **Download:** Primary button, icon Download
- **Delete:** Danger button, icon Trash2
- **Restore:** Ghost button, icon RotateCcw

---

## Page 3: Storage Statistics Page

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  Storage Statistics                                         │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐          │
│  │ Total   │ │ Files   │ │ This    │ │ Avg     │          │
│  │ 15.5 GB │ │ 45      │ │ Month   │ │ Size    │          │
│  │         │ │         │ │ 2.3 GB  │ │ 344 MB  │          │
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘          │
│                                                             │
│  ┌─────────────────────────────┐ ┌─────────────────────┐   │
│  │                             │ │                     │   │
│  │  Storage Over Time          │ │ By Database         │   │
│  │  ──────────────────────     │ │ ────────────        │   │
│  │                             │ │                     │   │
│  │  📈 Line Chart              │ │ prod_db     8.2 GB │   │
│  │     (30 days)               │ │ staging     3.1 GB │   │
│  │                             │ │ analytics   4.2 GB │   │
│  │                             │ │                     │   │
│  │                             │ │ [Chart: Pie]        │   │
│  │                             │ │                     │   │
│  └─────────────────────────────┘ └─────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

#### Stats Cards
- **Grid:** 4 columns, equal width
- **Background:** `#181818`
- **Border:** `1px solid #2e2e2e`
- **Border radius:** 8px
- **Padding:** 20px

- **Label:** 12px, uppercase, color `#71717a`
- **Value:** 28px, font-bold, color `#fafafa`
- **Change:** 12px, color `#22c55e` (up) or `#ef4444` (down)

#### Line Chart
- **Background:** `#181818`
- **Border:** `1px solid #2e2e2e`
- **Border radius:** 8px
- **Padding:** 24px

- **Line color:** `#3b82f6`
- **Fill:** `rgba(59, 130, 246, 0.1)`
- **Grid lines:** `#2e2e2e`
- **Axis labels:** 12px, color `#71717a`
- **Tooltip:** bg `#252525`, border `#3b82f6`

#### Database Breakdown
- **List style:** Horizontal bars
- **Bar color:** Based on database type
- **Label:** 14px, color `#fafafa`
- **Size:** 14px, font-mono, color `#a1a1aa`

---

## Component Specs

### File Type Icons

| Type | Icon | Color |
|------|------|-------|
| PostgreSQL dump | Database | `#336791` |
| MySQL dump | Database | `#4479a1` |
| MongoDB dump | Database | `#47a248` |
| Compressed (.gz) | FileArchive | `#3b82f6` |
| Generic | File | `#71717a``

### File Size Formatting

| Size | Display |
|------|---------|
| < 1 KB | `{bytes} B` |
| < 1 MB | `{kb} KB` |
| < 1 GB | `{mb} MB` |
| >= 1 GB | `{gb} GB` |

### Relative Time Display

| Time | Display |
|------|---------|
| < 1 min | "Just now" |
| < 1 hour | "{n} minutes ago" |
| < 24 hours | "{n} hours ago" |
| Yesterday | "Yesterday" |
| < 7 days | "{n} days ago" |
| < 30 days | "{n} weeks ago" |
| >= 30 days | "MMM DD, YYYY" |

---

## Responsive Behavior

### Mobile (< 768px)
- Stats cards: 2x2 grid
- Table: Card view for each file
- Charts: Full width, stacked

### Tablet (768px - 1024px)
- Stats cards: 2x2 grid
- Table: Horizontal scroll
- Charts: Side by side

### Desktop (> 1024px)
- Stats cards: 4 columns
- Full table view
- Charts side by side
