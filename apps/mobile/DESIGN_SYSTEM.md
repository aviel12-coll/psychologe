# Therapy Simulator - Design System

## Overview
This design system was created to give the app a modern, wellness-inspired aesthetic suitable for a mental health training application. The design emphasizes calm, trustworthy colors, generous spacing, and clear hierarchy while maintaining full RTL support.

## Color Palette

### Light Mode
```
Primary:        #6B5DD3 (Soft Purple)
Primary Dark:   #5647B8
Primary Light:  #8B7FE8

Background:     #F8F7FC (Subtle lavender-gray)
BG Secondary:   #FFFFFF
BG Elevated:    #FFFFFF

Foreground:     #1A1A2E (Deep navy)
FG Secondary:   #4A4A68
FG Tertiary:    #8E8EA9

Success:        #10B981 (Green)
Warning:        #F59E0B (Amber)
Danger:         #DC2626 (Red)
Info:           #3B82F6 (Blue)

Border:         #E5E4ED
Border Light:   #F0EFF7
Card:           #FFFFFF
Card Shadow:    rgba(107, 93, 211, 0.08)
```

### Dark Mode
```
Primary:        #8B7FE8 (Brighter purple for contrast)
Primary Dark:   #6B5DD3
Primary Light:  #A99FF0

Background:     #0F0F1A (Deep dark)
BG Secondary:   #1A1A2E
BG Elevated:    #232341

Foreground:     #F8F7FC (Near white)
FG Secondary:   #C1C1D7
FG Tertiary:    #8E8EA9

Success:        #34D399
Warning:        #FBBF24
Danger:         #F87171
Info:           #60A5FA

Border:         #2D2D4A
Border Light:   #232341
Card:           #1A1A2E
Card Shadow:    rgba(0, 0, 0, 0.3)
```

## Typography Scale

| Name        | Size | Weight | Line Height | Use Case |
|-------------|------|--------|-------------|----------|
| Hero        | 32px | 700    | 40px        | Main landing titles |
| Title 1     | 28px | 700    | 36px        | Screen titles |
| Title 2     | 24px | 600    | 32px        | Section titles |
| Title 3     | 20px | 600    | 28px        | Subsection titles |
| Headline    | 17px | 600    | 24px        | Card titles, names |
| Body        | 16px | 400    | 24px        | Main content |
| Body Medium | 16px | 500    | 24px        | Emphasized body |
| Callout     | 15px | 400    | 22px        | Secondary content |
| Subheadline | 14px | 400    | 20px        | Metadata, details |
| Footnote    | 13px | 400    | 18px        | Supplementary info |
| Caption     | 12px | 400    | 16px        | Labels, timestamps |
| Label       | 11px | 600    | 16px        | Uppercase labels |

## Spacing Scale (8pt Grid)

```
XS:    4px   - Minimal spacing, tight gaps
SM:    8px   - Small spacing
MD:    12px  - Medium spacing
Base:  16px  - Standard spacing (default)
LG:    20px  - Large spacing
XL:    24px  - Extra large spacing
XXL:   32px  - 2x extra large
XXXL:  40px  - 3x extra large
```

## Border Radius

```
SM:   8px   - Small elements (tags, pills)
MD:   12px  - Medium elements (buttons, inputs)
LG:   16px  - Large elements (cards, chat bubbles)
XL:   20px  - Extra large elements
Full: 9999  - Circular elements
```

## Shadows

```
Small:
  - Offset: (0, 1)
  - Opacity: 0.05
  - Radius: 2px
  - Elevation: 1

Medium:
  - Offset: (0, 2)
  - Opacity: 0.08
  - Radius: 8px
  - Elevation: 3

Large:
  - Offset: (0, 4)
  - Opacity: 0.12
  - Radius: 16px
  - Elevation: 5
```

## Components

### Button Variants

**Primary**
- Background: Primary color
- Text: White
- Use: Main actions (start session, submit)

**Secondary**
- Background: Elevated background
- Border: Standard border
- Text: Foreground color
- Use: Alternative actions

**Outline**
- Background: Transparent
- Border: Primary color
- Text: Primary color
- Use: Tertiary actions, less emphasis

**Ghost**
- Background: Transparent
- Border: None
- Text: Secondary foreground
- Use: Minimal actions (back, continue)

**Danger**
- Background: Transparent
- Border: Danger color
- Text: Danger color
- Use: Critical actions (help/crisis)

### Card
- Background: Card color
- Border: 1px, border color
- Radius: LG (16px)
- Shadow: Small
- Padding: SM (12px), MD (16px), or LG (20px)

### Chat Bubbles

**Patient**
- Background: Primary color
- Text: White
- Alignment: Start (left in LTR, right in RTL)
- Max Width: 85%
- Font Weight: 500

**Therapist**
- Background: Therapist bubble color (light purple tint)
- Text: Secondary foreground
- Alignment: End (right in LTR, left in RTL)
- Max Width: 85%
- Includes technique tag above bubble

**Narration**
- Text: Tertiary foreground
- Style: Italic
- No bubble background
- Font: Subheadline

### Input
- Background: Elevated background
- Border: 1px, border color
- Radius: MD (12px)
- Padding: MD vertical, Base horizontal
- Min Height: 88px
- Max Height: 160px

## Animation Durations

```
Fast: 150ms  - Quick interactions
Base: 200ms  - Standard transitions
Slow: 300ms  - Complex animations
```

## Usage Guidelines

### Colors
- Use Primary for interactive elements and key actions
- Reserve Danger color for help/crisis actions only
- Use semantic colors (success/warning/info) sparingly
- Maintain sufficient contrast ratios for accessibility

### Typography
- Never go below Caption (12px) for readable text
- Use Body or larger for main content
- Maintain consistent line heights for readability
- Keep RTL direction in mind for all text

### Spacing
- Follow the 8pt grid system consistently
- Use Base (16px) as default for most spacing
- Increase spacing generously between sections
- Don't be afraid of white space

### Components
- Always use Button component instead of raw Pressable
- Wrap related content in Card components
- Use appropriate button variants to establish hierarchy
- Keep touch targets at least 44pt (HIT constant)

## Direction (RTL and LTR)

The app is bilingual, so direction is per language and comes from
`useWords()` in `src/lang.ts`, not from the theme:
- Text alignment and order use the `dir` and `dirCenter` styles
- `writingDirection` is set on every text style, both languages
- Rows whose child order is direction-dependent use the `row` style
- A control at the reader's start edge uses `startEdge`
- `I18nManager.forceRTL` is deliberately never called: it needs a relaunch,
  and switching language must not cost a running session
- Arrows live inside the strings in `UI`, so they turn round with the text

## Accessibility

- Minimum touch target: 44pt × 44pt
- Sufficient color contrast ratios
- Semantic accessibilityRole on interactive elements
- accessibilityLabel for important actions
- accessibilityState for toggles and selections

## Customization

All design tokens are centralized in `src/theme.ts`. To adjust:

1. **Colors**: Modify the `light` and `dark` Theme objects
2. **Typography**: Update the `typography` object
3. **Spacing**: Adjust the `spacing` object
4. **Radius**: Change values in the `radius` object
5. **Shadows**: Modify the `shadows` object

Example:
```typescript
// Change primary color
const light: Theme = {
  ...
  primary: '#YOUR_COLOR',
  ...
};
```

## Design Philosophy

The design system was inspired by modern wellness apps (Laura AI, Calm, Headspace) with these principles:

1. **Calm & Trustworthy**: Soft colors that don't overwhelm
2. **Clear Hierarchy**: Typography and spacing establish clear information architecture
3. **Professional**: Appropriate for clinical training context
4. **Approachable**: Not cold or sterile, but warm and supportive
5. **Accessible**: High contrast, large touch targets, clear affordances
6. **RTL-Native**: Hebrew support is first-class, not an afterthought

## Future Enhancements

Consider adding:
- Illustration system (abstract, calming visuals)
- Icon set (minimal, consistent style)
- Animation library (subtle, meaningful motion)
- Loading states (skeletons, progressive loading)
- Empty states (helpful, encouraging messages)
- Toast/notification system (non-intrusive feedback)
