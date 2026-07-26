# Prompt: Login & Auth Pages

## Overview
Generate authentication pages for WebBackupManager - an internal backup management tool for System Admins and DevOps engineers.

**Design Style:** Dark theme, professional, minimal, inspired by Linear/Vercel Dashboard.

---

## Page 1: Login Page

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                        ┌─────────────┐                     │
│                        │   Logo      │                     │
│                        │   WebBackup │                     │
│                        │   Manager   │                     │
│                        └─────────────┘                     │
│                                                             │
│                   ┌───────────────────────┐                │
│                   │                       │                │
│                   │   Welcome back        │                │
│                   │   Sign in to continue │                │
│                   │                       │                │
│                   │   ┌───────────────┐   │                │
│                   │   │ Username      │   │                │
│                   │   │ [...........] │   │                │
│                   │   └───────────────┘   │                │
│                   │                       │                │
│                   │   ┌───────────────┐   │                │
│                   │   │ Password      │   │                │
│                   │   │ [...........] │   │                │
│                   │   └───────────────┘   │                │
│                   │                       │                │
│                   │   ☐ Remember me       │                │
│                   │                       │                │
│                   │   [    Sign In    ]   │                │
│                   │                       │                │
│                   │   Forgot password?    │                │
│                   │                       │                │
│                   └───────────────────────┘                │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Visual Specifications
- **Background:** `#0a0a0a` (dark bg-primary)
- **Card:** `#181818` (surface-card) with `border: 1px solid #2e2e2e`
- **Card width:** 400px, centered
- **Card padding:** 32px
- **Border radius:** 8px (radius-lg)
- **Shadow:** `0 25px 50px -12px rgb(0 0 0 / 0.25)`

### Typography
- **Title "Welcome back":** Inter, 24px, font-semibold, color `#fafafa`
- **Subtitle:** Inter, 14px, color `#a1a1aa`
- **Input labels:** Inter, 14px, font-medium, color `#fafafa`
- **"Forgot password?":** Inter, 14px, color `#3b82f6` (primary-500), hover underline

### Input Fields
- **Background:** `#111111` (bg-secondary)
- **Border:** `1px solid #2e2e2e`
- **Border radius:** 6px
- **Padding:** 10px 12px
- **Text color:** `#fafafa`
- **Placeholder color:** `#52525b`
- **Focus state:** Border color `#3b82f6`, ring `0 0 0 2px rgba(59, 130, 246, 0.2)`

### Buttons
- **Sign In button:**
  - Background: `#3b82f6` (primary-500)
  - Hover: `#2563eb` (primary-600)
  - Text: white, 14px, font-medium
  - Padding: 10px 16px
  - Border radius: 6px
  - Full width
  - Cursor: pointer

### States to Generate

#### 1. Default State
- Empty form, placeholder text visible
- Sign In button enabled

#### 2. Filled State
- Username: "admin"
- Password: "••••••••"
- Remember me: checked

#### 3. Loading State
- Sign In button shows spinner
- Button text: "Signing in..."
- Button disabled, opacity 70%

#### 4. Error State
- Red border around inputs
- Error message below form: "Invalid username or password"
- Error text color: `#ef4444`
- Error icon (AlertCircle) next to message

#### 5. Validation Error State
- Username field: "Username is required" (below field)
- Password field: "Password must be at least 8 characters" (below field)

---

## Page 2: Forgot Password Page

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                        ┌─────────────┐                     │
│                        │   Logo      │                     │
│                        └─────────────┘                     │
│                                                             │
│                   ┌───────────────────────┐                │
│                   │                       │                │
│                   │   Reset password      │                │
│                   │                       │                │
│                   │   Enter your email    │                │
│                   │   and we'll send you  │                │
│                   │   a reset link        │                │
│                   │                       │                │
│                   │   ┌───────────────┐   │                │
│                   │   │ Email         │   │                │
│                   │   │ [...........] │   │                │
│                   │   └───────────────┘   │                │
│                   │                       │                │
│                   │   [  Send Reset Link ]│                │
│                   │                       │                │
│                   │   ← Back to login     │                │
│                   │                       │                │
│                   └───────────────────────┘                │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### States to Generate

#### 1. Default State
- Empty email field
- Send button enabled

#### 2. Success State
- Green checkmark icon
- Message: "Reset link sent! Check your email."
- Text color: `#22c55e`
- "Back to login" link visible

#### 3. Loading State
- Button shows spinner
- Text: "Sending..."

---

## Page 3: Reset Password Page

### Layout
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                   ┌───────────────────────┐                │
│                   │                       │                │
│                   │   Set new password    │                │
│                   │                       │                │
│                   │   Enter your new      │                │
│                   │   password below      │                │
│                   │                       │                │
│                   │   ┌───────────────┐   │                │
│                   │   │ New Password  │   │                │
│                   │   │ [...........] │   │                │
│                   │   └───────────────┘   │                │
│                   │                       │                │
│                   │   ┌───────────────┐   │                │
│                   │   │ Confirm       │   │                │
│                   │   │ [...........] │   │                │
│                   │   └───────────────┘   │                │
│                   │                       │                │
│                   │   Password strength:  │                │
│                   │   ████████░░ Strong   │                │
│                   │                       │                │
│                   │   [  Reset Password ] │                │
│                   │                       │                │
│                   └───────────────────────┘                │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Password Strength Indicator
- **Weak:** 25% width, color `#ef4444`
- **Fair:** 50% width, color `#f59e0b`
- **Good:** 75% width, color `#06b6d4`
- **Strong:** 100% width, color `#22c55e`

---

## Color Tokens Reference

```css
/* Backgrounds */
--bg-primary: #0a0a0a;
--bg-secondary: #111111;
--surface-card: #181818;
--surface-border: #2e2e2e;

/* Text */
--text-primary: #fafafa;
--text-secondary: #a1a1aa;
--text-tertiary: #71717a;

/* Primary */
--primary-500: #3b82f6;
--primary-600: #2563eb;

/* Status */
--success: #22c55e;
--error: #ef4444;
--warning: #f59e0b;
```

---

## Component Specs

### Logo Area
- Icon: Database or Shield icon (32px)
- Text: "WebBackupManager", 20px, font-semibold
- Color: `#fafafa`

### Input Fields
- Height: 40px
- Font: Inter, 14px
- Icon (optional): 16px, left-aligned

### Checkbox
- Custom styled checkbox
- Unchecked: border `#2e2e2e`, bg transparent
- Checked: bg `#3b82f6`, checkmark white
- Label: "Remember me", 14px, color `#a1a1aa`

### Links
- Color: `#3b82f6`
- Hover: underline
- Font: 14px

---

## Responsive Behavior

### Mobile (< 640px)
- Card takes full width with 16px padding
- Reduce title size to 20px
- Stack elements vertically

### Tablet (640px - 1024px)
- Card width: 400px, centered

### Desktop (> 1024px)
- Card width: 400px, centered
- Vertically centered in viewport

---

## Accessibility
- All inputs have visible labels
- Error messages linked to inputs via aria-describedby
- Focus indicators visible
- Tab order: Username → Password → Remember me → Sign In → Forgot password
