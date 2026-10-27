# Design Changes Summary

## Before & After Comparison

This document details the visual changes made to each screen and component.

---

## Theme System

### Before
- 6 colors only: bg, fg, muted, line, card, danger
- No typography system
- No spacing constants (hardcoded values)
- No shadows

### After
- **21 colors**: Comprehensive palette with semantic meaning
  - Multiple foreground levels (primary, secondary, tertiary)
  - Background hierarchy (bg, bgSecondary, bgElevated)
  - Brand colors (primary, primaryDark, primaryLight)
  - Semantic colors (success, warning, danger, info)
  - Specialized colors (chat bubbles, borders)
- **Typography scale**: 11 predefined text styles (hero → caption)
- **Spacing system**: 8pt grid with 8 levels (xs → xxxl)
- **Border radius**: 5 levels (sm → full)
- **Shadows**: 3 predefined shadow styles
- **Animation durations**: Standardized timing

---

## Screen-by-Screen Changes

### 1. Disclaimer Screen

**Before:**
- Basic card with 1px border
- Plain buttons (just background color changes)
- Title: 24px, generic spacing
- Hardcoded padding/margins

**After:**
- Elevated Card component with subtle shadow
- Button component with proper variants
  - "Help" button: danger variant (outlined red)
  - "Continue" button: primary variant (purple filled)
- Title: 28px (Title1 style) with proper spacing
- Consistent spacing using 8pt grid
- Better visual hierarchy with section grouping

### 2. Resume Screen

**Before:**
- Simple bordered card
- Plain text buttons
- Minimal spacing between elements

**After:**
- Elevated Card component showing saved session
- Button variants:
  - "Continue": primary (emphasized)
  - "Start Fresh": ghost (de-emphasized)
- Better typographic hierarchy
- More breathing room with generous spacing

### 3. Crisis (Help Resources) Screen

**Before:**
- Basic cards with borders
- Simple action buttons
- Minimal visual hierarchy

**After:**
- Elevated Card components for each resource
- Enhanced action buttons with primary color
- Better touch feedback (ripple effect)
- Improved header with back button
- More breathing room between resources
- Better visual separation of content

### 4. Picker (Case List) Screen

**Before:**
- Simple bordered rectangles
- Tight spacing
- Minimal visual feedback on press

**After:**
- Elevated Card components for each case
- Smooth opacity change on press
- Better spacing between cards
- Improved typography hierarchy (name vs metadata)
- Loading indicator uses themed color

### 5. Session Screen

#### Header
**Before:**
- Simple border, white/dark background
- Basic text button for exit
- Small help button

**After:**
- Elevated background with subtle border
- Touch feedback on exit button (background ripple)
- Better spacing and padding
- Consistent with app-wide header style

#### Signals Bar
**Before:**
- Simple border, basic text
- Tight spacing

**After:**
- Elevated background color
- Better text color hierarchy
- Improved spacing between items
- More readable typography

#### Chat Interface (Major Change)
**Before:**
- Plain text for all messages
- Patient: bold black text
- Therapist: gray text, slight indent
- Narration: italic gray text
- Technique tags: tiny bordered boxes

**After:**
- **Patient messages**: Purple bubble, white text, left-aligned
  - Font: Body (16px), weight 500
  - Max width: 85%
  - Rounded corners (16px)
- **Therapist messages**: Light purple tinted bubble, right-aligned
  - Secondary text color
  - Font: Callout (15px)
  - Technique tag: Small purple pill above bubble
  - Max width: 85%
  - Rounded corners (16px)
- **Narration**: Italic, tertiary color, no bubble
  - Font: Subheadline (14px)
- Much clearer visual distinction between speakers
- More comfortable spacing between messages

#### Composer
**Before:**
- Plain TextInput with border
- Send button: solid background
- End button: outlined

**After:**
- Themed Input component with proper styling
- Button components with proper variants
- Send button: Primary variant with loading state
- End button: Ghost variant
- Better spacing in button row
- Elevated background color

### 6. Review Screen

#### Formulation & Disposition
**Before:**
- Plain pill buttons (black border when off, black background when on)
- Tight spacing
- Generic submit button

**After:**
- Styled pill buttons:
  - Off: Light background, standard border
  - On: Primary purple background, white text, bold
  - Touch feedback (opacity)
- Better section grouping with spacing
- Form sections properly organized
- Button component for submit

#### Debrief
**Before:**
- Simple bordered rows
- Basic typography

**After:**
- Refined data rows with proper color hierarchy
- Better label/value distinction
- Improved spacing between rows
- Section organization for better scanning

---

## Component Library

### Button Component
**5 Variants Created:**

1. **Primary**: Purple background, white text
   - Use: Main actions
   - Example: "Start Session", "Submit"

2. **Secondary**: White/elevated background, bordered
   - Use: Alternative actions
   - Example: Secondary choices

3. **Outline**: Transparent background, purple border
   - Use: Tertiary actions
   - Example: Optional actions

4. **Ghost**: Transparent, no border, gray text
   - Use: Minimal actions
   - Example: "Back", "Cancel"

5. **Danger**: Transparent, red border, red text
   - Use: Critical actions
   - Example: "Help" / Crisis button

**Features:**
- Loading state with spinner
- Disabled state (50% opacity)
- Size variants (sm, md, lg)
- Full-width option
- Proper touch feedback

### Card Component
**Features:**
- Elevated surface with subtle shadow
- Rounded corners (16px)
- Configurable padding (sm, md, lg)
- Configurable gap between children
- Adapts to theme (light/dark)

### ChatBubble Component
**Features:**
- Three types: patient, therapist, narration
- Proper alignment and max-width
- Rounded corners
- Technique tags for therapist messages
- Theme-aware colors

### Input Component
**Features:**
- Themed background and border
- Proper RTL support
- Multiline support
- Min/max height constraints
- Consistent with design system

---

## Color Comparison

### Primary Actions
- **Before**: Simple black/white (fg/bg)
- **After**: Purple (#6B5DD3) - calming, trustworthy

### Text Hierarchy
- **Before**: 
  - Main: Black/White
  - Secondary: Gray (#6b6b6b / #9a9a9a)
- **After**: 
  - Primary: #1A1A2E / #F8F7FC (deep navy / near-white)
  - Secondary: #4A4A68 / #C1C1D7 (medium)
  - Tertiary: #8E8EA9 (subtle)

### Backgrounds
- **Before**: 
  - Main: #fafafa / #141414
  - Card: #ffffff / #1c1c1c
- **After**: 
  - Main: #F8F7FC / #0F0F1A (subtle lavender tint)
  - Secondary: #FFFFFF / #1A1A2E
  - Elevated: #FFFFFF / #232341 (for headers, composer)

### Borders
- **Before**: Single gray (#dddddd / #333333)
- **After**: 
  - Standard: #E5E4ED / #2D2D4A
  - Light: #F0EFF7 / #232341

---

## Typography Changes

### Screen Titles
- **Before**: 24px, weight 600
- **After**: 28px (Title1), weight 700, -0.3 letter-spacing
- **Impact**: More prominent, better hierarchy

### Body Text
- **Before**: 15px, variable line-height
- **After**: 16px (Body), 24px line-height, consistent
- **Impact**: More readable, better rhythm

### Labels
- **Before**: 13px, weight 600
- **After**: 11px (Label), weight 600, 0.5 letter-spacing, uppercase
- **Impact**: Clearer distinction, more professional

### Chat Messages
- **Before**: 
  - Patient: 16px, weight 500
  - Therapist: 15px
- **After**: 
  - Patient: 16px (Body), weight 500 in white
  - Therapist: 15px (Callout) in secondary color
- **Impact**: Better distinction, more conversational feel

---

## Spacing Changes

### Screen Padding
- **Before**: 20px everywhere
- **After**: 20px (spacing.lg) with consistent system
- **Impact**: Can now vary contextually

### Element Gaps
- **Before**: Hardcoded 10px, 12px, etc.
- **After**: 
  - Tight: 8px (spacing.sm)
  - Normal: 16px (spacing.base)
  - Loose: 24px (spacing.xl)
- **Impact**: Consistent rhythm, easier maintenance

### Card Padding
- **Before**: 14px hardcoded
- **After**: 
  - Small: 12px (spacing.md)
  - Medium: 16px (spacing.base)
  - Large: 20px (spacing.lg)
- **Impact**: Flexibility while maintaining consistency

---

## Visual Polish

### Shadows
- **Before**: None
- **After**: Subtle shadows on cards
- **Impact**: Better depth perception, elevated surfaces

### Border Radius
- **Before**: 
  - Cards: 10px
  - Buttons: 8px
- **After**: 
  - Cards: 16px (radius.lg)
  - Buttons: 12px (radius.md)
  - Chat bubbles: 16px (radius.lg)
- **Impact**: More modern, softer feel

### Touch Feedback
- **Before**: Basic opacity on Pressable
- **After**: 
  - Ripple effects on buttons
  - Smooth opacity transitions
  - Visual feedback on all interactive elements
- **Impact**: Better user confidence in interactions

---

## Maintained Features

✅ **RTL Support**: All text still uses `rtl` and `rtlCenter` helpers  
✅ **Safe Area Handling**: Notches and home indicators properly respected  
✅ **Keyboard Avoidance**: Session screen composer still adapts to keyboard  
✅ **Dark Mode**: Full support with appropriate color adjustments  
✅ **App Logic**: Zero changes to game state, data flow, or business logic  
✅ **Expo Go Compatible**: No new native dependencies added  

---

## Testing Checklist

When testing on iPhone via Expo Go:

### Visual
- [ ] Colors look calming and professional
- [ ] Typography is readable at all sizes
- [ ] Spacing feels generous but not excessive
- [ ] Chat bubbles clearly distinguish patient/therapist
- [ ] Cards have subtle but visible shadows
- [ ] Dark mode looks balanced

### Interaction
- [ ] All buttons have visible press states
- [ ] Touch targets feel comfortable (especially Help button)
- [ ] Keyboard appears/disappears smoothly in chat
- [ ] Scrolling is smooth on all screens
- [ ] Transitions feel natural

### RTL/Hebrew
- [ ] All Hebrew text aligns right
- [ ] Numbers appear on correct side in Hebrew text
- [ ] Navigation arrows point correctly
- [ ] Chat bubbles align properly

### Safe Areas
- [ ] Header respects notch/status bar
- [ ] Composer respects home indicator
- [ ] Content not hidden behind rounded corners

### Accessibility
- [ ] All touch targets ≥44pt
- [ ] Text contrast is sufficient
- [ ] Help button is always visible and accessible
