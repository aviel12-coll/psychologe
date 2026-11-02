# Testing Guide - UI Redesign

## Quick Start

### 1. Run the App
```bash
cd apps/mobile
npm start
# or
expo start
```

Then scan the QR code with Expo Go on your iPhone.

### 2. Check Out the New Branch
```bash
git checkout cursor/ui-redesign-laura-inspired-657a
```

---

## What Changed?

### At a Glance
- **Colors**: Soft purple primary (#6B5DD3), warm neutral backgrounds
- **Typography**: More hierarchy, better readability
- **Spacing**: More generous, breathing room
- **Components**: Reusable buttons, cards, chat bubbles
- **Polish**: Shadows, rounded corners, smooth interactions

### Key Visual Changes
1. **Chat interface**: Colored bubbles for patient (purple) vs therapist (light purple tint)
2. **Cards**: Subtle shadows and consistent styling throughout
3. **Buttons**: 5 distinct variants with proper hierarchy
4. **Colors**: Calming palette inspired by wellness apps

---

## Testing Checklist

### Basic Functionality ✓
Walk through the entire app flow to ensure nothing broke:

- [ ] **Launch**: Disclaimer screen appears
- [ ] **Accept disclaimer**: Navigate to case list
- [ ] **Select a case**: Enter the session
- [ ] **Chat interface**: Send messages, see responses
- [ ] **Complete session**: Go through formulation/disposition
- [ ] **Review**: Check debrief screen
- [ ] **Help button**: Access from any screen
- [ ] **Resume**: Close and reopen app, check saved state

### Visual Check 🎨

#### Disclaimer Screen
- [ ] Title is prominent (28px)
- [ ] Card has subtle shadow
- [ ] Help button is red/outlined
- [ ] Continue button is purple/filled
- [ ] Spacing feels generous

#### Case Picker
- [ ] Each case is in a card
- [ ] Cards have shadows
- [ ] Touch feedback on press (opacity change)
- [ ] Help button visible

#### Session Screen - Header
- [ ] Header has subtle background color
- [ ] Exit button has ripple effect on press
- [ ] Patient name centered
- [ ] Help button accessible

#### Session Screen - Chat
**This is the biggest change!**

- [ ] **Patient messages**: Purple bubbles, white text, aligned right
- [ ] **Therapist messages**: Light purple bubbles, gray text, aligned left
- [ ] **Technique tags**: Small pills above therapist messages
- [ ] **Narration**: No bubble, italic, gray text
- [ ] Clear visual distinction between speakers
- [ ] Messages don't stretch full width (max 85%)
- [ ] Comfortable spacing between messages

#### Session Screen - Composer
- [ ] Input has subtle background
- [ ] Send button is purple
- [ ] End button is minimal (ghost)
- [ ] Buttons properly sized

#### Review Screen
- [ ] Pill buttons change color when selected (off: light, on: purple)
- [ ] Sections properly spaced
- [ ] Typography hierarchy clear

#### Crisis Screen
- [ ] Resource cards have shadows
- [ ] Action buttons are blue
- [ ] Back button has feedback
- [ ] Content well-spaced

### RTL Check (Hebrew) 🔄
- [ ] All Hebrew text aligns right
- [ ] Numbers appear on correct side of Hebrew text
- [ ] Chat bubbles align correctly (patient right, therapist left)
- [ ] Navigation arrows point right (→ for back)
- [ ] No text appears backwards or jumbled

### Dark Mode 🌙
Toggle dark mode in your iPhone settings:

- [ ] Background is dark navy/purple (#0F0F1A)
- [ ] Text is light and readable
- [ ] Primary color is brighter purple
- [ ] Cards have darker backgrounds
- [ ] Shadows still visible (darker)
- [ ] Good contrast throughout

### Interaction Polish 💫
- [ ] Buttons have visible press states
- [ ] Touch targets feel comfortable (≥44pt)
- [ ] No accidental taps on small elements
- [ ] Smooth animations/transitions
- [ ] Help button easy to hit in any state

### Keyboard Behavior ⌨️
In the chat interface:

- [ ] Keyboard appears smoothly
- [ ] Input resizes appropriately
- [ ] Composer adjusts for keyboard height
- [ ] Transcript scrolls to latest message
- [ ] Can dismiss keyboard by swiping down
- [ ] Home indicator cleared when keyboard up

### Safe Areas 📱
On iPhone with notch:

- [ ] Content not hidden behind notch
- [ ] Header respects status bar
- [ ] Composer respects home indicator
- [ ] No clipping at rounded corners
- [ ] Scrollable content reaches edges safely

---

## Common Issues to Watch For

### 🔴 Red Flags (Report These)
- Text appears backwards or jumbled
- Chat bubbles overlap or extend off screen
- Buttons too small to tap comfortably
- Colors look wrong (too bright, too dark)
- Spacing too tight or too loose
- Shadows missing or too strong
- Keyboard covers input
- Content hidden behind notch

### 🟡 Subjective Feedback (Nice to Have)
- Does the color palette feel calming?
- Is the hierarchy clear?
- Do the chat bubbles feel conversational?
- Is the spacing comfortable?
- Do the buttons feel distinct enough?
- Any colors you'd prefer adjusted?

---

## Quick Comparison

### Old Design
- Minimal colors (black/white/gray)
- Plain text chat (no bubbles)
- Simple borders
- Tight spacing
- Basic buttons

### New Design
- Soft purple primary color
- Chat bubbles (patient: purple, therapist: light tint)
- Elevated cards with shadows
- Generous spacing
- 5 button variants

---

## Feedback Areas

When providing feedback, please note:

1. **Colors**: Do they feel appropriate for a therapy training app?
2. **Readability**: Is text easy to read at all sizes?
3. **Spacing**: Too tight? Too loose? Just right?
4. **Chat UI**: Do bubbles help distinguish speakers?
5. **Usability**: Any interaction issues?
6. **Performance**: Any lag or stuttering?

---

## Design Tokens Quick Reference

### Primary Color
- Light mode: `#6B5DD3` (soft purple)
- Dark mode: `#8B7FE8` (lighter purple for contrast)

### Key Spacing
- Small gap: 8px
- Normal gap: 16px
- Large gap: 24px

### Border Radius
- Cards: 16px
- Buttons: 12px
- Chat bubbles: 16px

### Typography (Light Mode)
- Title: #1A1A2E (deep navy)
- Body: #4A4A68 (medium)
- Muted: #8E8EA9 (light)

---

## Making Adjustments

All design values are in `apps/mobile/src/theme.ts`. Easy to change:

### Change Primary Color
```typescript
const light: Theme = {
  ...
  primary: '#YOUR_NEW_COLOR',
  ...
};
```

### Adjust Spacing
```typescript
export const spacing = {
  ...
  base: 20, // Was 16px, now 20px
  ...
};
```

### Modify Typography
```typescript
export const typography = {
  ...
  body: {
    fontSize: 18, // Was 16px, now 18px
    ...
  },
  ...
};
```

---

## Need Help?

- **Design System Docs**: See `DESIGN_SYSTEM.md`
- **Change Details**: See `DESIGN_CHANGES.md`
- **PR**: https://github.com/aviel12-coll/psychologe/pull/1

Questions? Feedback? Let me know!
