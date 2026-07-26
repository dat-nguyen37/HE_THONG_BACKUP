---
name: Pro-Admin Interface
colors:
  surface: '#10131a'
  surface-dim: '#10131a'
  surface-bright: '#363941'
  surface-container-lowest: '#0b0e15'
  surface-container-low: '#191b23'
  surface-container: '#1d2027'
  surface-container-high: '#272a31'
  surface-container-highest: '#32353c'
  on-surface: '#e1e2ec'
  on-surface-variant: '#c2c6d6'
  inverse-surface: '#e1e2ec'
  inverse-on-surface: '#2e3038'
  outline: '#8c909f'
  outline-variant: '#424754'
  surface-tint: '#adc6ff'
  primary: '#adc6ff'
  on-primary: '#002e6a'
  primary-container: '#4d8eff'
  on-primary-container: '#00285d'
  inverse-primary: '#005ac2'
  secondary: '#b4c5ff'
  on-secondary: '#002a78'
  secondary-container: '#0053db'
  on-secondary-container: '#cdd7ff'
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
  secondary-fixed: '#dbe1ff'
  secondary-fixed-dim: '#b4c5ff'
  on-secondary-fixed: '#00174b'
  on-secondary-fixed-variant: '#003ea8'
  tertiary-fixed: '#ffdcc6'
  tertiary-fixed-dim: '#ffb786'
  on-tertiary-fixed: '#311400'
  on-tertiary-fixed-variant: '#723600'
  background: '#10131a'
  on-background: '#e1e2ec'
  surface-variant: '#32353c'
typography:
  headline-lg:
    fontFamily: Inter
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-lg-mobile:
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
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  gutter: 16px
  margin-mobile: 16px
  margin-desktop: 32px
  max-width: 1440px
---

## Brand & Style
The design system is engineered for high-density information management and rapid task execution, specifically tailored for system administrators. The aesthetic is defined by **High-Performance Minimalism**, drawing inspiration from modern developer tools. 

The personality is clinical, precise, and authoritative. By utilizing a deep charcoal and obsidian palette, the interface reduces eye strain during long monitoring sessions while using high-contrast typography and vibrant functional accents to guide the user's attention. The emotional response is one of absolute control and technical reliability.

## Colors
The palette is built on a "layered darkness" philosophy. The base layers use near-black tones to establish depth, while the UI elements emerge through progressively lighter grey surfaces.

- **Primary & Action**: The primary blue (#3b82f6) is reserved for high-intent actions and active states. 
- **Surface Strategy**: `background_primary` is for the main application shell, while `background_secondary` and `surface_card` provide tonal separation for navigation sidebars and content modules.
- **Feedback**: Success, Error, and Warning colors use high-saturation tokens to ensure critical system alerts are immediately visible against the dark background.

## Typography
This design system utilizes **Inter** exclusively to maintain a systematic, utilitarian feel. The hierarchy is tight, with a base size of 14px to maximize data density.

- **Headings**: Use Semi-bold weights with negative letter-spacing to create a compact, "Vercel-like" editorial feel.
- **Body**: Standardized at 14px for optimal legibility in technical logs and data tables.
- **Labels**: Small, uppercase labels should be used for metadata and category headers to provide clear structural scaffolding without competing with primary content.

## Layout & Spacing
The layout follows a **Fixed-Fluid Hybrid** model. While the main content container adheres to a max-width of 1440px on desktop to prevent line lengths from becoming unreadable, the internal grid is fluid.

- **Rhythm**: All spacing is derived from a 4px baseline.
- **Grid**: A 12-column grid is used for dashboard layouts. Gutters are fixed at 16px to maintain high density.
- **Responsive**: On mobile devices, margins shrink to 16px, and complex data tables should transition to card-based stacks or horizontal scroll containers.

## Elevation & Depth
Elevation is communicated through **Tonal Layering** and **Low-Contrast Outlines** rather than heavy shadows. 

1. **Floor**: `background_primary` (#0a0a0a).
2. **Raised**: `background_secondary` (#111111) used for sidebars and headers.
3. **Overlay**: `surface_card` (#181818) for main content units and modals.

Each raised element must feature a 1px solid border (`surface_border`). Shadows should be extremely subtle (0px 4px 12px rgba(0,0,0,0.5)) and only used on the highest level of elevation, such as dropdown menus or modals, to provide a "lift" from the dark base.

## Shapes
The shape language is disciplined and "Soft-Industrial." 

- **Global Radius**: A default of 6px is used for interactive elements like buttons and inputs to provide a modern, accessible feel without appearing too "bubbly."
- **Containers**: Larger containers and cards use an 8px radius to create a clear structural hierarchy.
- **Focus States**: Focus rings should follow the curvature of the element with a 2px offset.

## Components
- **Buttons**: Primary buttons use the 500-blue background with white text. Ghost buttons use `surface_border` and `text_secondary`. Height is standardized at 36px for standard and 40px for large.
- **Inputs**: 40px height, `background_secondary` fill, and `surface_border`. Focus state triggers a `primary-500` 1px border and a subtle 3px outer glow.
- **Cards**: Background is `surface_card` with a 1px `surface_border`. Use for grouping related data points or server status summaries.
- **Chips**: Used for status indicators (e.g., "Active", "Offline"). These should use a low-opacity version of the status color for the background and the full-opacity hex for the text.
- **Checkboxes**: Custom 16x16px squares. Unchecked: `surface_border` outline. Checked: `primary-500` fill with a white checkmark icon.
- **Data Tables**: Row heights should be 48px. Use 1px bottom borders for rows; avoid vertical grid lines to maintain a clean, modern aesthetic.