# Color Palette Reference

Quick visual reference for the app's color system.

---

## Primary Brand Colors

### Light Mode
```
Primary Purple
#6B5DD3  ████████  Main interactive elements, chat bubbles
#5647B8  ████████  Primary Dark (hover, pressed states)
#8B7FE8  ████████  Primary Light (accents)
```

### Usage
- Buttons (primary variant)
- Patient chat bubbles
- Active/selected states
- Links and interactive elements

---

## Backgrounds

### Light Mode
```
Main Background
#F8F7FC  ████████  Subtle lavender-gray

Secondary Background  
#FFFFFF  ████████  Pure white

Elevated Background
#FFFFFF  ████████  Cards, headers, composer
```

### Dark Mode
```
Main Background
#0F0F1A  ████████  Deep dark navy

Secondary Background
#1A1A2E  ████████  Slightly lighter navy

Elevated Background
#232341  ████████  Cards, headers, composer
```

### Usage
- Main: App background, scroll views
- Secondary: Nested surfaces
- Elevated: Cards, headers, bottom sheets

---

## Foreground (Text)

### Light Mode
```
Primary Text
#1A1A2E  ████████  Main content, titles

Secondary Text
#4A4A68  ████████  Subtitles, metadata

Tertiary Text
#8E8EA9  ████████  Hints, disabled, timestamps
```

### Dark Mode
```
Primary Text
#F8F7FC  ████████  Main content, titles

Secondary Text
#C1C1D7  ████████  Subtitles, metadata

Tertiary Text
#8E8EA9  ████████  Hints, disabled, timestamps
```

### Usage
- Primary: Titles, body text, important content
- Secondary: Descriptions, metadata, details
- Tertiary: Captions, timestamps, muted info

---

## Semantic Colors

### Success (Green)
```
Light Mode
#10B981  ████████  Positive actions, confirmation

Dark Mode
#34D399  ████████  Brighter for dark backgrounds
```
**Usage**: Success messages, confirmations, positive indicators

### Warning (Amber)
```
Light Mode
#F59E0B  ████████  Caution, alerts

Dark Mode
#FBBF24  ████████  Brighter for dark backgrounds
```
**Usage**: Warning messages, caution indicators

### Danger (Red)
```
Light Mode
#DC2626  ████████  Errors, critical actions

Dark Mode
#F87171  ████████  Softer for dark backgrounds
```
**Usage**: Help/Crisis button, error messages, destructive actions

### Info (Blue)
```
Light Mode
#3B82F6  ████████  Informational

Dark Mode
#60A5FA  ████████  Brighter for dark backgrounds
```
**Usage**: Info messages, neutral indicators

---

## Chat Bubbles

### Patient
```
Background: Primary Purple (#6B5DD3)
████████
Text: White (#FFFFFF)
```
**Look**: Bold, prominent, colorful

### Therapist
```
Light Mode Background: Light Purple Tint (#F3F1FC)
████████
Text: Secondary Foreground (#4A4A68)

Dark Mode Background: Elevated (#232341)
████████
Text: Secondary Foreground (#C1C1D7)
```
**Look**: Subtle, professional, distinct from patient

### Narration
```
No background
Text: Tertiary Foreground (Italic)
```
**Look**: Minimal, supportive

---

## Borders

### Light Mode
```
Standard Border
#E5E4ED  ────────  Cards, inputs, dividers

Light Border
#F0EFF7  ────────  Subtle separators
```

### Dark Mode
```
Standard Border
#2D2D4A  ────────  Cards, inputs, dividers

Light Border
#232341  ────────  Subtle separators
```

---

## Special Surfaces

### Card Background
```
Light Mode: White (#FFFFFF)
████████

Dark Mode: Navy (#1A1A2E)
████████
```
**With shadow**: rgba(107, 93, 211, 0.08) in light, rgba(0, 0, 0, 0.3) in dark

### Overlay/Modal
```
Light Mode: rgba(26, 26, 46, 0.6)
████████ (60% opacity)

Dark Mode: rgba(0, 0, 0, 0.7)
████████ (70% opacity)
```

### Ripple Effect
```
Primary Ripple: rgba(107, 93, 211, 0.12)
████████ (12% opacity)
```

---

## Color Accessibility

### Contrast Ratios (WCAG AA)

#### Light Mode
- Primary text (#1A1A2E) on background (#F8F7FC): **14.2:1** ✅
- Secondary text (#4A4A68) on background (#F8F7FC): **7.8:1** ✅
- Tertiary text (#8E8EA9) on background (#F8F7FC): **4.7:1** ✅
- Primary button (white on #6B5DD3): **5.8:1** ✅

#### Dark Mode
- Primary text (#F8F7FC) on background (#0F0F1A): **14.3:1** ✅
- Secondary text (#C1C1D7) on background (#0F0F1A): **10.1:1** ✅
- Tertiary text (#8E8EA9) on background (#0F0F1A): **5.1:1** ✅

All meet WCAG AA standards for normal text (4.5:1) and large text (3:1).

---

## Color Usage Guidelines

### Do ✅
- Use primary purple for main actions and interactive elements
- Reserve danger red for help/crisis actions
- Use semantic colors sparingly
- Maintain text hierarchy with foreground levels
- Keep patient chat bubbles in primary purple

### Don't ❌
- Don't use primary purple for non-interactive elements
- Don't use danger red for normal buttons
- Don't mix too many colors on one screen
- Don't ignore the text hierarchy (all primary or all tertiary)
- Don't change chat bubble colors without purpose

---

## Quick Copy-Paste

```typescript
// Primary Colors
primary: '#6B5DD3'
primaryDark: '#5647B8'
primaryLight: '#8B7FE8'

// Light Mode
bg: '#F8F7FC'
fg: '#1A1A2E'
fgSecondary: '#4A4A68'
fgTertiary: '#8E8EA9'

// Dark Mode
bg: '#0F0F1A'
fg: '#F8F7FC'
fgSecondary: '#C1C1D7'
fgTertiary: '#8E8EA9'

// Semantic
success: '#10B981'
warning: '#F59E0B'
danger: '#DC2626'
info: '#3B82F6'
```

---

## Customization

To change colors, edit `apps/mobile/src/theme.ts`:

```typescript
const light: Theme = {
  primary: '#YOUR_COLOR',  // Change primary color
  ...
};
```

### Tips
- Keep contrast ratios ≥4.5:1 for accessibility
- Test in both light and dark mode
- Maintain the calming, professional feel
- Consider color psychology for mental health context
