# Prompt: Database Connection Management Pages

## Overview
Generate database connection management pages for WebBackupManager - manage PostgreSQL, MySQL, MongoDB connections.

**Design Style:** Dark theme, professional, data-dense, inspired by Linear/Vercel Dashboard.

---

## Page 1: Connection List Page

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│ [Sidebar 260px]  │                                          │
│                  │  Database Connections     [+ Add New]    │
│  Logo            │  Manage your database connections        │
│  ───────         │  ────────────────────────────────────    │
│  Dashboard       │                                          │
│  Connections ●   │  ┌─────────────────────────────────┐    │
│  Backups         │  │ [🔍 Search connections...]       │    │
│  Schedules       │  └─────────────────────────────────┘    │
│  Files           │                                          │
│  Restore         │  ┌─────────────────────────────────┐    │
│  ───────         │  │ Name         Type      Status   │    │
│  Users           │  ├─────────────────────────────────┤    │
│  Settings        │  │ prod_db      PostgreSQL ● Connected│
│                  │  │ staging_db   MySQL     ● Connected│
│                  │  │ analytics    MongoDB   ● Error    │
│                  │  │ dev_db       PostgreSQL ● Connected│
│                  │  └─────────────────────────────────┘    │
│                  │                                          │
│                  │  Showing 4 of 4 connections              │
└──────────────────┴──────────────────────────────────────────┘
```

### Visual Specifications

#### Sidebar
- **Width:** 260px
- **Background:** `#111111` (bg-secondary)
- **Border right:** `1px solid #2e2e2e`
- **Logo area:** 64px height, padding 16px
- **Nav items:** 
  - Padding: 10px 16px
  - Margin: 2px 8px
  - Border radius: 6px
  - Text: 14px, color `#a1a1aa`
  - Hover: bg `#1a1a1a`
  - Active: bg `#1a1a1a`, color `#fafafa`, left border `2px solid #3b82f6`

#### Page Header
- **Title:** "Database Connections", 24px, font-bold, color `#fafafa`
- **Subtitle:** "Manage your database connections", 14px, color `#a1a1aa`
- **Add button:** 
  - Background: `#3b82f6`
  - Icon: Plus (16px) + "Add Connection"
  - Padding: 8px 16px
  - Border radius: 6px

#### Search Bar
- **Background:** `#181818`
- **Border:** `1px solid #2e2e2e`
- **Icon:** Search, 16px, color `#71717a`
- **Placeholder:** "Search connections..."
- **Height:** 40px

#### Connection Table
- **Header:**
  - Background: `#111111`
  - Text: 12px, uppercase, letter-spacing 0.05em, color `#71717a`
  - Padding: 12px 16px
  - Border bottom: `1px solid #2e2e2e`

- **Rows:**
  - Padding: 16px
  - Border bottom: `1px solid #2e2e2e`
  - Hover: bg `#1a1a1a`
  - Text: 14px, color `#fafafa`

- **Database Type Badge:**
  - PostgreSQL: bg `#1e3a5f`, text `#60a5fa`, icon elephant
  - MySQL: bg `#1e3a5f`, text `#60a5fa`, icon dolphin
  - MongoDB: bg `#1a3a1a`, text `#4ade80`, icon leaf

- **Status Indicator:**
  - Connected: dot `#22c55e` + text "Connected"
  - Error: dot `#ef4444` + text "Error"
  - Testing: dot `#f59e0b` + text "Testing..."

#### Pagination
- **Position:** Bottom right
- **Text:** "Showing 1-10 of 25 connections"
- **Buttons:** Previous, 1, 2, 3, ..., Next

### States to Generate

#### 1. Default State (with data)
- Table with 4-5 connections
- Mix of PostgreSQL, MySQL, MongoDB
- Mix of Connected and Error status

#### 2. Empty State
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                      ┌─────────┐                           │
│                      │  📦    │                           │
│                      └─────────┘                           │
│                                                             │
│                No connections yet                           │
│                                                             │
│          Add your first database connection                 │
│          to start backing up your data.                     │
│                                                             │
│                  [+ Add Connection]                         │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```
- Icon: Database (48px), color `#52525b`
- Title: "No connections yet", 18px, font-semibold
- Description: 14px, color `#71717a`
- Button: Primary style

#### 3. Loading State
- Skeleton rows (3-4 rows)
- Skeleton: bg `#252525`, animate pulse
- Shimmer effect from left to right

#### 4. Search No Results
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                      ┌─────────┐                           │
│                      │  🔍    │                           │
│                      └─────────┘                           │
│                                                             │
│                No connections found                         │
│                                                             │
│          Try adjusting your search term                     │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

#### 5. Error State
```
┌─────────────────────────────────────────────────────────────┐
│  ⚠️ Failed to load connections                              │
│                                                             │
│  Something went wrong while fetching connections.           │
│  Please try again.                                          │
│                                                             │
│  [Retry]                                                    │
└─────────────────────────────────────────────────────────────┘
```

---

## Page 2: Add/Edit Connection Form

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  ← Back    Add Database Connection                          │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │  Connection Details                                 │   │
│  │  ─────────────────                                  │   │
│  │                                                     │   │
│  │  Connection Name *                                  │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ e.g., Production Database                   │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  Database Type *                                    │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ PostgreSQL                          ▼       │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  ┌──────────────────┐ ┌──────────────────┐        │   │
│  │  │ Host *           │ │ Port *           │        │   │
│  │  │ [..............] │ │ [5432]           │        │   │
│  │  └──────────────────┘ └──────────────────┘        │   │
│  │                                                     │   │
│  │  ┌──────────────────┐ ┌──────────────────┐        │   │
│  │  │ Username *       │ │ Password *       │        │   │
│  │  │ [..............] │ │ [••••••••] 👁    │        │   │
│  │  └──────────────────┘ └──────────────────┘        │   │
│  │                                                     │   │
│  │  Database Name *                                    │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │ my_database                                 │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  │                                                     │   │
│  │  [🔌 Test Connection]                              │   │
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

#### Form Container
- **Max width:** 640px
- **Background:** `#181818`
- **Border:** `1px solid #2e2e2e`
- **Border radius:** 8px
- **Padding:** 24px

#### Section Title
- **"Connection Details":** 18px, font-semibold, color `#fafafa`
- **Divider:** 1px solid `#2e2e2e`

#### Form Fields
- **Label:** 14px, font-medium, color `#fafafa`
- **Required asterisk:** color `#ef4444`
- **Input:** 
  - Height: 40px
  - Background: `#111111`
  - Border: `1px solid #2e2e2e`
  - Border radius: 6px
  - Padding: 10px 12px
  - Focus: border `#3b82f6`

#### Select Dropdown
- Same styling as input
- Dropdown arrow: ChevronDown icon
- Dropdown menu:
  - Background: `#181818`
  - Border: `1px solid #2e2e2e`
  - Options padding: 10px 12px
  - Hover: bg `#252525`
  - Selected: bg `#1a1a2e`

#### Test Connection Button
- **Style:** Secondary/Outline
- **Icon:** Plug (16px)
- **Text:** "Test Connection"
- **Padding:** 10px 16px

#### Footer Buttons
- **Cancel:** Ghost button, color `#a1a1aa`
- **Save:** Primary button, bg `#3b82f6`

### States to Generate

#### 1. Default State
- Empty form
- Database type: PostgreSQL selected
- Port: 5432 (auto-fill for PostgreSQL)

#### 2. Filled State
- All fields filled with sample data
- Password masked with eye icon

#### 3. Test Connection - Success
```
[✓] Connection successful
    Response time: 45ms
    Database size: 2.4 GB
```
- Green border around result box
- Icon: CheckCircle, color `#22c55e`

#### 4. Test Connection - Failure
```
[✗] Connection failed
    Error: Could not connect to host:5432
    Please check your credentials and try again.
```
- Red border around result box
- Icon: XCircle, color `#ef4444`

#### 5. Test Connection - Loading
```
[◌] Testing connection...
```
- Spinner icon
- Text: "Testing connection..."
- Button disabled

#### 6. Validation Errors
- Red border on invalid fields
- Error text below each field
- "Host is required"
- "Port must be between 1 and 65535"

#### 7. Saving State
- Save button shows spinner
- Text: "Saving..."
- All fields disabled

---

## Page 3: Connection Detail Page

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│  ← Back    Production Database          [Edit] [Delete]    │
│  ──────────────────────────────────────────────────────     │
│                                                             │
│  ┌─────────────────────┐ ┌─────────────────────┐          │
│  │ Connection Info     │ │ Storage Stats       │          │
│  │ ──────────────────  │ │ ──────────────      │          │
│  │                     │ │                     │          │
│  │ Type: PostgreSQL    │ │ Total Backups: 12   │          │
│  │ Host: 10.0.1.50    │ │ Total Size: 4.2 GB  │          │
│  │ Port: 5432         │ │ Last Backup: 2h ago │          │
│  │ Database: prod_db   │ │                     │          │
│  │ Status: ● Connected │ │ [View All Backups]  │          │
│  │                     │ │                     │          │
│  └─────────────────────┘ └─────────────────────┘          │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                                                     │   │
│  │  Recent Backups                                     │   │
│  │  ────────────────                                   │   │
│  │                                                     │   │
│  │  2024-01-15 10:30  │ 245 MB  │ ✓ Completed         │   │
│  │  2024-01-14 10:30  │ 243 MB  │ ✓ Completed         │   │
│  │  2024-01-13 10:30  │ 241 MB  │ ✗ Failed            │   │
│  │                                                     │   │
│  │  [View All]                                         │   │
│  │                                                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications

#### Info Cards
- **Grid:** 2 columns, gap 24px
- **Card background:** `#181818`
- **Border:** `1px solid #2e2e2e`
- **Border radius:** 8px
- **Padding:** 24px

#### Info Rows
- **Label:** 14px, color `#71717a`
- **Value:** 14px, color `#fafafa`, font-medium
- **Gap between rows:** 12px

#### Status Badge
- **Connected:** bg `#0f2a1a`, text `#22c55e`, dot + "Connected"
- **Error:** bg `#2a0f0f`, text `#ef4444`, dot + "Error"

#### Recent Backups Table
- Same styling as connection list table
- Status icons: CheckCircle (green), XCircle (red)

---

## Component Specs

### Database Type Icons
```
PostgreSQL: 🐘 (or custom elephant icon)
MySQL: 🐬 (or custom dolphin icon)  
MongoDB: 🍃 (or custom leaf icon)
```

### Connection Card (for grid view alternative)
```
┌─────────────────────────────────────┐
│  🐘 PostgreSQL                      │
│  ──────────────────────────────     │
│  Production Database                │
│  10.0.1.50:5432/prod_db             │
│                                     │
│  ● Connected    Last backup: 2h ago │
│                                     │
│  [Test] [Edit] [⋮ More]            │
└─────────────────────────────────────┘
```

### Action Menu (More button)
```
┌─────────────────────┐
│ 📋 View Details     │
│ ✏️ Edit Connection  │
│ 🔄 Test Connection  │
│ ─────────────────── │
│ 🗑️ Delete           │
└─────────────────────┘
```

---

## Responsive Behavior

### Mobile (< 768px)
- Sidebar: Hidden, hamburger menu
- Cards stack vertically
- Table becomes card list

### Tablet (768px - 1024px)
- Sidebar: Collapsed (icons only)
- 2-column grid becomes 1 column

### Desktop (> 1024px)
- Full sidebar
- 2-column grid

---

## Color Tokens Reference

```css
/* Database Type Colors */
--db-postgresql: #336791;
--db-mysql: #4479a1;
--db-mongodb: #47a248;

/* Status Colors */
--status-connected: #22c55e;
--status-error: #ef4444;
--status-testing: #f59e0b;
```
