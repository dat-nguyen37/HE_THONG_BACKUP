# DESIGN.md - WebBackupManager Design System

> **Single Source of Truth** cho phong cách thiết kế, layout, components, và visual language của dự án WebBackupManager.

---

## 1. Tổng quan

### 1.1 Sản phẩm
WebBackupManager là ứng dụng web nội bộ (internal tool) dành cho System Admin và DevOps để quản lý backup/restore database.

### 1.2 Phong cách thiết kế
- **Style:** Professional, Clean, Minimal
- **Tone:** Technical, Precise, Trustworthy
- **Inspiration:** Linear, Vercel Dashboard, Railway

### 1.3 Đối tượng người dùng
- System Admin (primary)
- DevOps Engineer (secondary)
- Kỹ thuật, quen thuộc với công cụ terminal/dashboard

### 1.4 Nguyên tắc thiết kế
1. **Clarity** - Thông tin rõ ràng, dễ quét mắt
2. **Efficiency** - Thao tác nhanh, ít clicks
3. **Reliability** - Trạng thái rõ ràng, error handling tốt
4. **Density** - Hiển thị nhiều thông tin trên 1 màn hình (data-dense)

---

## 2. Color Palette

### 2.1 Light Theme

```css
/* Primary - Blue (Trust, Professional) */
--primary-50: #eff6ff;
--primary-100: #dbeafe;
--primary-200: #bfdbfe;
--primary-300: #93c5fd;
--primary-400: #60a5fa;
--primary-500: #3b82f6;  /* Main primary */
--primary-600: #2563eb;
--primary-700: #1d4ed8;
--primary-800: #1e40af;
--primary-900: #1e3a8a;

/* Neutral - Gray (Text, Borders, Background) */
--neutral-50: #f8fafc;
--neutral-100: #f1f5f9;
--neutral-200: #e2e8f0;
--neutral-300: #cbd5e1;
--neutral-400: #94a3b8;
--neutral-500: #64748b;
--neutral-600: #475569;
--neutral-700: #334155;
--neutral-800: #1e293b;
--neutral-900: #0f172a;

/* Success - Green (Thành công) */
--success-50: #f0fdf4;
--success-100: #dcfce7;
--success-500: #22c55e;
--success-600: #16a34a;
--success-700: #15803d;

/* Warning - Yellow (Cảnh báo) */
--warning-50: #fffbeb;
--warning-100: #fef3c7;
--warning-500: #f59e0b;
--warning-600: #d97706;
--warning-700: #b45309;

/* Error - Red (Lỗi, Nguy hiểm) */
--error-50: #fef2f2;
--error-100: #fee2e2;
--error-500: #ef4444;
--error-600: #dc2626;
--error-700: #b91c1c;

/* Info - Cyan (Thông tin) */
--info-50: #ecfeff;
--info-100: #cffafe;
--info-500: #06b6d4;
--info-600: #0891b2;
```

### 2.2 Dark Theme (Default cho DevOps tool)

```css
/* Background */
--bg-primary: #0a0a0a;
--bg-secondary: #111111;
--bg-tertiary: #1a1a1a;
--bg-elevated: #222222;

/* Surface */
--surface-card: #181818;
--surface-hover: #252525;
--surface-active: #2a2a2a;
--surface-border: #2e2e2e;

/* Text */
--text-primary: #fafafa;
--text-secondary: #a1a1aa;
--text-tertiary: #71717a;
--text-disabled: #52525b;

/* Primary (Blue) */
--primary-400: #60a5fa;
--primary-500: #3b82f6;
--primary-600: #2563eb;

/* Status Colors (same saturation, adjusted for dark) */
--success: #22c55e;
--warning: #f59e0b;
--error: #ef4444;
--info: #06b6d4;
```

### 2.3 Semantic Colors

```css
/* Backup Status */
--status-pending: var(--neutral-400);
--status-running: var(--primary-500);
--status-completed: var(--success-500);
--status-failed: var(--error-500);
--status-cancelled: var(--warning-500);

/* Connection Status */
--status-connected: var(--success-500);
--status-disconnected: var(--neutral-400);
--status-error: var(--error-500);

/* Database Type Colors */
--db-postgresql: #336791;  /* PostgreSQL blue */
--db-mysql: #4479a1;       /* MySQL blue */
--db-mongodb: #47a248;     /* MongoDB green */
```

---

## 3. Typography

### 3.1 Font Stack

```css
/* Sans-serif (UI, Labels, Body) */
--font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;

/* Monospace (Code, Commands, Logs) */
--font-mono: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace;
```

### 3.2 Type Scale

```css
/* Font Sizes */
--text-xs: 0.75rem;    /* 12px - Caption, Badge */
--text-sm: 0.875rem;   /* 14px - Small text, Table cells */
--text-base: 1rem;     /* 16px - Body text */
--text-lg: 1.125rem;   /* 18px - Subtitles */
--text-xl: 1.25rem;    /* 20px - Card titles */
--text-2xl: 1.5rem;    /* 24px - Section titles */
--text-3xl: 1.875rem;  /* 30px - Page titles */
--text-4xl: 2.25rem;   /* 36px - Hero text */

/* Font Weights */
--font-normal: 400;
--font-medium: 500;
--font-semibold: 600;
--font-bold: 700;

/* Line Heights */
--leading-tight: 1.25;
--leading-normal: 1.5;
--leading-relaxed: 1.75;
```

### 3.3 Typography Usage

| Element | Font | Size | Weight | Line Height |
|---------|------|------|--------|-------------|
| Page Title (h1) | Sans | 3xl | Bold | Tight |
| Section Title (h2) | Sans | 2xl | Semibold | Tight |
| Card Title (h3) | Sans | xl | Semibold | Normal |
| Subtitle (h4) | Sans | lg | Medium | Normal |
| Body text | Sans | base | Normal | Normal |
| Small text | Sans | sm | Normal | Normal |
| Caption | Sans | xs | Normal | Normal |
| Code/Command | Mono | sm | Normal | Relaxed |
| Log output | Mono | xs | Normal | Relaxed |
| Data table cell | Sans | sm | Normal | Normal |
| Badge | Sans | xs | Medium | Normal |

---

## 4. Spacing & Layout

### 4.1 Spacing Scale

```css
--space-0: 0;
--space-1: 0.25rem;  /* 4px */
--space-2: 0.5rem;   /* 8px */
--space-3: 0.75rem;  /* 12px */
--space-4: 1rem;     /* 16px */
--space-5: 1.25rem;  /* 20px */
--space-6: 1.5rem;   /* 24px */
--space-8: 2rem;     /* 32px */
--space-10: 2.5rem;  /* 40px */
--space-12: 3rem;    /* 48px */
--space-16: 4rem;    /* 64px */
```

### 4.2 Border Radius

```css
--radius-sm: 0.25rem;   /* 4px - Small elements (badge, tag) */
--radius-md: 0.375rem;  /* 6px - Buttons, inputs */
--radius-lg: 0.5rem;    /* 8px - Cards, modals */
--radius-xl: 0.75rem;   /* 12px - Large cards */
--radius-full: 9999px;  /* Pill shape */
```

### 4.3 Shadows (Light Theme)

```css
--shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
--shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);
--shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
--shadow-xl: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1);
```

### 4.4 Layout Grid

```css
/* Main Layout */
--sidebar-width: 260px;
--sidebar-collapsed-width: 64px;
--header-height: 64px;
--content-max-width: 1400px;

/* Grid System */
--grid-columns: 12;
--grid-gutter: 24px;
```

### 4.5 Layout Structure

```
┌─────────────────────────────────────────────────────────────┐
│                         Header (64px)                        │
├──────────┬──────────────────────────────────────────────────┤
│          │                                                  │
│  Sidebar │                  Content                         │
│  (260px) │                                                  │
│          │   ┌────────────────────────────────────────┐    │
│          │   │            Page Header                  │    │
│          │   ├────────────────────────────────────────┤    │
│          │   │                                        │    │
│          │   │            Page Content                │    │
│          │   │                                        │    │
│          │   └────────────────────────────────────────┘    │
│          │                                                  │
└──────────┴──────────────────────────────────────────────────┘
```

---

## 5. Components

### 5.1 Buttons

```jsx
// Primary Button
<button className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md font-medium">
  Backup Now
</button>

// Secondary Button
<button className="bg-transparent border border-neutral-300 hover:bg-neutral-100 text-neutral-700 px-4 py-2 rounded-md font-medium">
  Cancel
</button>

// Danger Button
<button className="bg-error-600 hover:bg-error-700 text-white px-4 py-2 rounded-md font-medium">
  Delete
</button>

// Ghost Button
<button className="bg-transparent hover:bg-neutral-100 text-neutral-600 px-4 py-2 rounded-md font-medium">
  View Details
</button>

// Icon Button
<button className="p-2 hover:bg-neutral-100 rounded-md">
  <Icon />
</button>
```

**Button Sizes:**
| Size | Padding | Font Size | Height |
|------|---------|-----------|--------|
| Small | px-3 py-1.5 | text-sm | 32px |
| Medium (default) | px-4 py-2 | text-sm | 36px |
| Large | px-6 py-3 | text-base | 44px |

### 5.2 Input Fields

```jsx
// Text Input
<input className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-md 
                  focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500
                  placeholder:text-neutral-400" />

// Select
<select className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-md
                   focus:outline-none focus:ring-2 focus:ring-primary-500" />

// Textarea
<textarea className="w-full px-3 py-2 bg-white border border-neutral-300 rounded-md
                     focus:outline-none focus:ring-2 focus:ring-primary-500
                     min-h-[100px] resize-y" />
```

### 5.3 Cards

```jsx
// Standard Card
<div className="bg-white border border-neutral-200 rounded-lg p-6">
  <h3 className="text-lg font-semibold text-neutral-900">Card Title</h3>
  <p className="mt-2 text-sm text-neutral-600">Card content...</p>
</div>

// Interactive Card (clickable)
<div className="bg-white border border-neutral-200 rounded-lg p-6 
                hover:border-primary-300 hover:shadow-md transition-all cursor-pointer">
  ...
</div>

// Stats Card
<div className="bg-white border border-neutral-200 rounded-lg p-6">
  <p className="text-sm font-medium text-neutral-500">Total Backups</p>
  <p className="mt-2 text-3xl font-bold text-neutral-900">1,234</p>
  <p className="mt-2 text-sm text-success-600">+12% from last month</p>
</div>
```

### 5.4 Status Badge

```jsx
// Badge Component
<span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                 bg-{status}-100 text-{status}-800">
  {statusText}
</span>

// Variants
// Completed: bg-success-100 text-success-800
// Running: bg-primary-100 text-primary-800
// Failed: bg-error-100 text-error-800
// Pending: bg-neutral-100 text-neutral-800
```

### 5.5 Data Table

```jsx
<table className="w-full">
  <thead>
    <tr className="border-b border-neutral-200">
      <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
        Name
      </th>
      <th className="px-4 py-3 text-left text-xs font-medium text-neutral-500 uppercase tracking-wider">
        Status
      </th>
    </tr>
  </thead>
  <tbody className="divide-y divide-neutral-200">
    <tr className="hover:bg-neutral-50">
      <td className="px-4 py-3 text-sm text-neutral-900">my_database</td>
      <td className="px-4 py-3">
        <Badge status="completed">Completed</Badge>
      </td>
    </tr>
  </tbody>
</table>
```

### 5.6 Modal / Dialog

```jsx
// Modal Overlay
<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
  // Modal Content
  <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
    // Header
    <div className="px-6 py-4 border-b border-neutral-200">
      <h2 className="text-lg font-semibold text-neutral-900">Confirm Delete</h2>
    </div>
    
    // Body
    <div className="px-6 py-4">
      <p className="text-sm text-neutral-600">
        Are you sure you want to delete this backup?
      </p>
    </div>
    
    // Footer
    <div className="px-6 py-4 border-t border-neutral-200 flex justify-end gap-3">
      <button className="btn-secondary">Cancel</button>
      <button className="btn-danger">Delete</button>
    </div>
  </div>
</div>
```

### 5.7 Toast / Notification

```jsx
// Toast Component
<div className="fixed bottom-4 right-4 z-50">
  <div className="bg-white border border-neutral-200 rounded-lg shadow-lg p-4 
                  flex items-start gap-3 max-w-sm">
    <Icon className="text-success-500" />
    <div>
      <p className="text-sm font-medium text-neutral-900">Backup completed</p>
      <p className="text-sm text-neutral-500">my_database backup finished successfully</p>
    </div>
    <button className="text-neutral-400 hover:text-neutral-600">×</button>
  </div>
</div>
```

---

## 6. Icons

### 6.1 Icon Library
- **Primary:** Lucide React (consistent, lightweight)
- **Alternative:** Heroicons, Tabler Icons

### 6.2 Common Icons

| Action | Icon Name |
|--------|-----------|
| Backup | `Database`, `Download`, `HardDriveDownload` |
| Restore | `Upload`, `HardDriveUpload`, `RotateCcw` |
| Delete | `Trash2` |
| Edit | `Pencil` |
| Add | `Plus` |
| Search | `Search` |
| Settings | `Settings` |
| User | `User` |
| Connection | `Plug`, `Link` |
| Schedule | `Calendar`, `Clock` |
| Success | `CheckCircle2` |
| Error | `XCircle`, `AlertCircle` |
| Warning | `AlertTriangle` |
| Info | `Info` |
| Download | `Download` |
| Upload | `Upload` |

### 6.3 Icon Sizes

```css
--icon-xs: 12px;   /* Inline badges */
--icon-sm: 16px;   /* Buttons, inputs */
--icon-md: 20px;   /* Default */
--icon-lg: 24px;   /* Section headers */
--icon-xl: 32px;   /* Empty states, heroes */
```

---

## 7. Pages Layout Patterns

### 7.1 Dashboard Page

```
┌─────────────────────────────────────────────────────────────┐
│ Page Title: Dashboard                                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐          │
│ │ Stat 1  │ │ Stat 2  │ │ Stat 3  │ │ Stat 4  │          │
│ │ 1,234   │ │ 45 GB   │ │ 12      │ │ 3       │          │
│ └─────────┘ └─────────┘ └─────────┘ └─────────┘          │
│                                                             │
│ ┌─────────────────────────┐ ┌─────────────────────────┐   │
│ │                         │ │                         │   │
│ │   Storage Chart         │ │   Recent Activity       │   │
│ │   (Line Chart)          │ │   (List)                │   │
│ │                         │ │                         │   │
│ └─────────────────────────┘ └─────────────────────────┘   │
│                                                             │
│ ┌─────────────────────────────────────────────────────┐   │
│ │                                                     │   │
│ │   Alerts / Warnings                                 │   │
│ │                                                     │   │
│ └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 List Page

```
┌─────────────────────────────────────────────────────────────┐
│ Page Title                              [+ Add New Button] │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ ┌─────────────────────────────────────────────────────┐   │
│ │ [Search Input............] [Filter] [Sort]          │   │
│ └─────────────────────────────────────────────────────┘   │
│                                                             │
│ ┌─────────────────────────────────────────────────────┐   │
│ │ Table Header                                        │   │
│ ├─────────────────────────────────────────────────────┤   │
│ │ Row 1                                               │   │
│ ├─────────────────────────────────────────────────────┤   │
│ │ Row 2                                               │   │
│ ├─────────────────────────────────────────────────────┤   │
│ │ Row 3                                               │   │
│ └─────────────────────────────────────────────────────┘   │
│                                                             │
│ ┌─────────────────────────────────────────────────────┐   │
│ │ < Prev    1  2  3  ...  10    Next >                │   │
│ └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 7.3 Detail Page

```
┌─────────────────────────────────────────────────────────────┐
│ ← Back    Page Title                    [Edit] [Delete]    │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ ┌─────────────────────────┐ ┌─────────────────────────┐   │
│ │                         │ │                         │   │
│ │   Main Info             │ │   Quick Stats           │   │
│ │   (Description, Status) │ │   (Numbers, Charts)     │   │
│ │                         │ │                         │   │
│ └─────────────────────────┘ └─────────────────────────┘   │
│                                                             │
│ ┌─────────────────────────────────────────────────────┐   │
│ │                                                     │   │
│ │   Tabs: [Overview] [History] [Logs] [Settings]     │   │
│ │                                                     │   │
│ │   Tab Content                                       │   │
│ │                                                     │   │
│ └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 7.4 Form Page

```
┌─────────────────────────────────────────────────────────────┐
│ Page Title                                                  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ ┌─────────────────────────────────────────────────────┐   │
│ │                                                     │   │
│ │   Section 1: Basic Information                      │   │
│ │   ┌─────────────────────────────────────────────┐  │   │
│ │   │ Label                                       │  │   │
│ │   │ [Input field...........................]    │  │   │
│ │   └─────────────────────────────────────────────┘  │   │
│ │   ┌─────────────────────────────────────────────┐  │   │
│ │   │ Label                                       │  │   │
│ │   │ [Select dropdown.........................]   │  │   │
│ │   └─────────────────────────────────────────────┘  │   │
│ │                                                     │   │
│ │   Section 2: Advanced Settings                      │   │
│ │   ...                                               │   │
│ │                                                     │   │
│ └─────────────────────────────────────────────────────┘   │
│                                                             │
│ ┌─────────────────────────────────────────────────────┐   │
│ │                                    [Cancel] [Save]  │   │
│ └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 8. Animation & Transitions

### 8.1 Transition Durations

```css
--duration-fast: 100ms;     /* Hover effects */
--duration-normal: 200ms;   /* Most transitions */
--duration-slow: 300ms;     /* Modals, dropdowns */
```

### 8.2 Common Transitions

```css
/* Hover effects */
transition: all 150ms ease;

/* Modal entry */
animation: fadeIn 200ms ease-out;

/* Toast entry */
animation: slideInRight 300ms ease-out;

/* Loading spinner */
animation: spin 1s linear infinite;
```

### 8.3 Loading States

- **Skeleton loaders** for content areas
- **Spinner** for buttons, inline actions
- **Progress bar** for long operations (backup, restore)

---

## 9. Responsive Design

### 9.1 Breakpoints

```css
--screen-sm: 640px;    /* Mobile landscape */
--screen-md: 768px;    /* Tablet */
--screen-lg: 1024px;   /* Desktop */
--screen-xl: 1280px;   /* Large desktop */
--screen-2xl: 1536px;  /* Extra large */
```

### 9.2 Responsive Strategy

| Breakpoint | Layout |
|------------|--------|
| < 768px | Mobile: Sidebar collapsed, stacked layout |
| 768px - 1024px | Tablet: Sidebar collapsed, 2-column grid |
| > 1024px | Desktop: Full sidebar, multi-column grid |

### 9.3 Mobile Considerations

- Sidebar: Hamburger menu toggle
- Tables: Horizontal scroll or card view
- Forms: Full-width inputs
- Actions: Bottom sheet for mobile actions

---

## 10. Accessibility

### 10.1 Color Contrast
- Text trên nền sáng: minimum 4.5:1 ratio
- Text trên nền tối: minimum 4.5:1 ratio
- Large text (18px+): minimum 3:1 ratio

### 10.2 Focus States
```css
/* Visible focus ring for keyboard navigation */
:focus-visible {
  outline: 2px solid var(--primary-500);
  outline-offset: 2px;
}
```

### 10.3 ARIA Labels
- Tất cả interactive elements có aria-label
- Icons có aria-hidden="true" hoặc aria-label
- Status indicators có aria-live="polite"

---

## 11. Code Examples (Tailwind CSS)

### 11.1 Page Header Component

```tsx
interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">{title}</h1>
        {description && (
          <p className="mt-1 text-sm text-neutral-500">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  );
}
```

### 11.2 Stats Card Component

```tsx
interface StatsCardProps {
  title: string;
  value: string | number;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon: React.ReactNode;
}

export function StatsCard({ title, value, change, changeType, icon }: StatsCardProps) {
  return (
    <div className="bg-white border border-neutral-200 rounded-lg p-6">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-neutral-500">{title}</p>
        <div className="p-2 bg-neutral-100 rounded-md">{icon}</div>
      </div>
      <p className="mt-2 text-3xl font-bold text-neutral-900">{value}</p>
      {change && (
        <p className={`mt-2 text-sm ${
          changeType === 'positive' ? 'text-success-600' : 
          changeType === 'negative' ? 'text-error-600' : 
          'text-neutral-500'
        }`}>
          {change}
        </p>
      )}
    </div>
  );
}
```

### 11.3 Empty State Component

```tsx
interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <div className="p-4 bg-neutral-100 rounded-full">{icon}</div>
      <h3 className="mt-4 text-lg font-semibold text-neutral-900">{title}</h3>
      <p className="mt-2 text-sm text-neutral-500 text-center max-w-sm">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
```

---

## 12. File Naming Conventions

### 12.1 Components
```
components/
├── Button/
│   ├── Button.tsx
│   ├── Button.test.tsx
│   └── index.ts
├── Card/
│   ├── Card.tsx
│   └── index.ts
└── ...
```

### 12.2 Pages
```
pages/
├── dashboard.tsx
├── connections/
│   ├── index.tsx        # List page
│   ├── [id].tsx         # Detail page
│   └── new.tsx          # Create page
└── backups/
    ├── index.tsx
    └── [id].tsx
```

---

## 13. Tools & Libraries

| Category | Tool |
|----------|------|
| CSS Framework | Tailwind CSS 3.x |
| Component Library | shadcn/ui (optional) |
| Icons | Lucide React |
| Charts | Recharts |
| Forms | React Hook Form + Zod |
| Tables | TanStack Table |
| Date Picker | react-datepicker |
| Code Highlight | Prism.js / highlight.js |
| Toast | Sonner |

---

## 14. References

- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Lucide Icons](https://lucide.dev/icons)
- [shadcn/ui](https://ui.shadcn.com)
- [Recharts](https://recharts.org)
- [WAI-ARIA Practices](https://www.w3.org/WAI/ARIA/apg/)

---

> **Note:** File này là living document. Cập nhật khi có thay đổi về design system.
