---
name: Obsidian Infrastructure
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#393939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1c1b1b'
  surface-container: '#201f1f'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353535'
  on-surface: '#e5e2e1'
  on-surface-variant: '#c2c6d6'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#313030'
  outline: '#8c909f'
  outline-variant: '#424754'
  surface-tint: '#adc6ff'
  primary: '#adc6ff'
  on-primary: '#002e6a'
  primary-container: '#4d8eff'
  on-primary-container: '#00285d'
  inverse-primary: '#005ac2'
  secondary: '#c6c6c7'
  on-secondary: '#2f3131'
  secondary-container: '#454747'
  on-secondary-container: '#b4b5b5'
  tertiary: '#ffb786'
  on-tertiary: '#502400'
  tertiary-container: '#df7412'
  on-tertiary-container: '#461f00'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#d8e2ff'
  primary-fixed-dim: '#adc6ff'
  on-primary-fixed: '#001a42'
  on-primary-fixed-variant: '#004395'
  secondary-fixed: '#e2e2e2'
  secondary-fixed-dim: '#c6c6c7'
  on-secondary-fixed: '#1a1c1c'
  on-secondary-fixed-variant: '#454747'
  tertiary-fixed: '#ffdcc6'
  tertiary-fixed-dim: '#ffb786'
  on-tertiary-fixed: '#311400'
  on-tertiary-fixed-variant: '#723600'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353535'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-md:
    fontFamily: Geist
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Geist
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.03em
  mono:
    fontFamily: jetbrainsMono
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  container-padding: 24px
  gutter: 16px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 24px
---

## Brand & Style

The design system is engineered for technical efficiency and high-density information management. It targets DevOps engineers and database administrators who require a focused, low-distraction environment. 

The aesthetic is a fusion of **Modern Minimalist** and **Developer-Centric** styles, drawing inspiration from high-performance tools like Linear and Vercel. It prioritizes clarity through a strict dark-mode-first approach, utilizing deep blacks, subtle border treatments, and precise typography to create a sophisticated, utility-driven interface. The emotional response is one of control, reliability, and technical precision.

## Colors

The palette is built on a "True Dark" foundation to maximize contrast and reduce eye strain during long sessions. 

- **Primary Layers**: Use `#0a0a0a` for the canvas and `#181818` for cards and raised surfaces. 
- **Borders**: All structural separation is handled by a subtle `#2e2e2e` border rather than heavy shadows.
- **Typography**: Employs a three-tier grayscale hierarchy to guide the eye from critical data to metadata.
- **Accents**: The Primary Blue (`#3b82f6`) is reserved for primary actions and active states. Database and Status colors are used as semantic indicators (chips, status dots, and icons) to provide instant visual grouping.

## Typography

This design system utilizes **Inter** for all UI elements to ensure maximum legibility and a neutral, professional tone. **Geist** is introduced for small labels and metadata to provide a technical, sharp edge.

- **Scale**: The system favors smaller, denser type scales typical of administrative dashboards.
- **Hierarchy**: Use `Text Primary` for titles, `Text Secondary` for descriptions, and `Text Tertiary` for timestamps or non-essential metadata.
- **Monospace**: For database queries, connection strings, or logs, use **JetBrains Mono** to maintain alignment and technical readability.

## Layout & Spacing

The layout philosophy follows a **Dense Fluid Grid**. It is designed to maximize information density without feeling cluttered.

- **Grid**: A 12-column system is used for desktop, collapsing to 1 column for mobile. 
- **Density**: Use an 8px base rhythm, but allow for 4px increments in tight components like data tables and sidebar lists.
- **Breakpoints**: 
  - Mobile: < 640px (16px margins)
  - Tablet: 640px - 1024px (20px margins)
  - Desktop: > 1024px (24px margins)
- **Sidebars**: Navigation should be fixed at 240px width on desktop to maintain a consistent workspace.

## Elevation & Depth

In this design system, depth is communicated through **Tonal Layering** and **Low-Contrast Outlines** rather than traditional shadows.

- **Level 0 (Base)**: `#0a0a0a` - The global background.
- **Level 1 (Surface)**: `#181818` - Used for cards, sidebars, and modals.
- **Borders**: Every surface at Level 1 must have a 1px solid border of `#2e2e2e`. 
- **Interactions**: On hover, surfaces can subtly lighten to `#222222` or receive a soft blue glow (`primary_color` at 10% opacity) if they are interactive elements.
- **Shadows**: Use only for high-level overlays (modals/dropdowns). These should be ultra-soft: `0 8px 30px rgba(0, 0, 0, 0.5)`.

## Shapes

The shape language is disciplined and geometric. 

- **Base Radius**: 6px for standard components (buttons, inputs, small cards).
- **Large Radius**: 8px for main containers or dashboard widgets.
- **Interactive States**: Maintain sharp corners for a more technical feel, only rounding where necessary to indicate "touchable" or "contained" areas.

## Components

- **Buttons**:
  - *Primary*: Background `#3b82f6`, Text `#fafafa`. No gradient.
  - *Secondary*: Background `#181818`, Border `#2e2e2e`, Text `#fafafa`.
  - *Ghost*: Background transparent, Text `#a1a1aa`, Hover Text `#fafafa`.
- **Inputs**:
  - Background `#0a0a0a`, Border `#2e2e2e`, Text `#fafafa`.
  - Focused state: Border `#3b82f6`, subtle outer glow of 2px.
- **Status Chips**:
  - Small, pill-shaped. Background at 10% opacity of the status color, Text at 100% opacity. For example, 'Connected' uses a dark green background with bright green text.
- **Cards**:
  - Minimal padding (16px or 20px). Use for grouping database metrics or backup job details.
- **Data Tables**:
  - No vertical borders. Horizontal borders only (`#2e2e2e`). Row hover state should be `#1c1c1c`.
- **Database Badges**:
  - Use the specific database colors (PostgreSQL, MySQL, MongoDB) as a 2px left-border accent on the card or as a solid-color icon prefix.