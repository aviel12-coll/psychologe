# The opening

A written direction for the first screen of the game, to be built by a
second session on the web and ported by a third to the phone. Nothing in
this document has been built. The illustration that goes with it is
`docs/opening-sketch.html`, which is a throwaway and says so in its own
first paragraph.

This is a direction and not a specification in one specific sense: every
number in it is a starting value that was chosen for a reason, and the
reason is written next to the number. If the build session changes a number
it should change the reason too, or say that the reason was wrong.

---

## 1. The brief, and the problem inside it

The ask was for the opening to feel like a game: "a glossy game," taking
inspiration from games and from apps like Laura, which an earlier design
document in this repository (`apps/mobile/DESIGN_SYSTEM.md`) names alongside
Calm and Headspace.

That ask contains a real conflict, and resolving it is most of the work
here.

Calm and Headspace are understated on purpose. Their job is to lower a
person's arousal, and every choice they make serves it: low contrast, slow
motion, few simultaneous events, no urgency anywhere. A game's opening is
loud on purpose. Its job is to build anticipation, and the usual tools are
scale, music, contrast, acceleration and spectacle.

Averaging them produces the worst available product: a soft screen with a
mild animation on it, which neither settles anybody nor promises anything.
That is the outcome to avoid, and it is also the default outcome, because
averaging is what happens when you take two references and do not decide.

## 2. The resolution

**Anticipation is not arousal, and this game already owns the strongest
anticipation device available to it.**

A game's opening builds anticipation. Calm's opening lowers arousal. Those
read as opposites only if you assume anticipation is built out of noise. It
is not. Anticipation is built out of withholding: something is about to
happen, it matters, and you do not yet know what it is. Noise is one way to
signal that something matters, and it is the cheapest way, which is why it
is the common one.

This game shipped the expensive way three weeks ago without calling it
that. The blind intake means a player can be handed a patient and told
nothing about who they are. A stranger is behind a door, you are about to
sit with them for an hour, and you do not know who. That is a game opening
made entirely out of restraint. It is also, line for line, the register
Calm works in. The conflict does not need to be split; it dissolves at the
level of mechanism.

So the first decision is: **the opening is built on the thing the engine
already does, and not on an effect laid over the thing the engine already
does.**

The second decision follows from it:

**Calm governs amplitude. The game governs structure.**

These are different axes, and the error is to think they compete on one.

- *Amplitude* is how loud: contrast, saturation, travel distance, speed,
  how many things move at once, how long a loop runs. Calm wins every one of
  these, without exception, and the palette the registry already ships is
  the ceiling.
- *Structure* is how composed: whether the screen has one subject, whether
  time is used deliberately, whether arriving is an event with a before and
  an after, whether the type has a hierarchy somebody decided on. Games win
  every one of these, and the project currently has almost none of them on
  its first screen.

You can take the whole of a game's structural discipline and spend it at
Calm's amplitude. What you cannot do is take a game's amplitude. That is the
rule the rest of this document applies.

The practical form of it: **gloss is spent on craft the player cannot name,
not on effects the player can.** Real easing curves instead of the browser's
defaults. A composed frame with one subject instead of a grid of equal
cards. Beats that are choreographed instead of simultaneous. One typographic
decision at a size the app otherwise never uses. Depth built from light.
One irreversible event. None of those is nameable by a player, and all of
them are what people mean when they say something feels expensive.

The third decision is a limit, and it comes from the subject rather than
from the references:

**The opening may not spend arousal, because the game is about to need it.**
Five minutes in, somebody in distress is sitting in front of the player and
saying something hard. That is where this product's intensity lives. An
opening that arrives at a high level has nothing left and has also lied
about what the next twenty minutes are like. A slot machine opening would be
a worse product even if it were more glossy, and it would also be a worse
*description* of the product.

## 3. What is there today, stated accurately

Worth writing down, because the brief I was given was slightly out of date
and the next session should not inherit the same gaps.

The web flow today is:

1. `RolePicker`. Four role cards (`מטפל`, `מורה`, `מאמן`, `מנחה`), each with
   a label and a blurb. Three of the four are disabled and carry the word
   `בהכנה`, because only the therapist has cases. Under them, the crisis
   note and the theme picker. The fiction line sits in the header.
2. `Picker`. The roster for the chosen role: a grid of cards, each a drawn
   figure in that patient's opening posture plus a name and an age. The
   fiction line is repeated here. Crisis note and theme picker again.
3. `Session`, which on a blind run opens on `Doorway`: the figure at 150px,
   the referral sentence, the appointment line, and a button to start.

Two corrections to what I was told, both load-bearing:

- **There is no blind-or-choose control anywhere in either app.**
  `startBlindRun` exists in `packages/engine/src/engine/intake.ts`, it is
  covered by `packages/engine/tests/intake.test.ts`, and nothing calls it.
  Blind is currently automatic for every therapist case (`Session` sets
  `blind: roleForCase(c).id === THERAPIST_ROLE`), and what the player
  chooses is *which* stranger, which is not quite the same game. The choice
  the brief asks the opening to carry is therefore a new feature with a
  tested engine function already waiting for it. That is the best possible
  position to be in and it should be used.

- **CSS logical properties work here and are mandatory.** The brief said
  `start` and `end` do not work in this repository. That is true of React
  Native, where `react-native-web` resolves `borderStartWidth` to
  `border-left-width` at build time and ignores direction; it is documented
  in `apps/mobile/src/theme.ts` and the phone's rule is to use
  `flexDirection: 'row-reverse'` with the edge as its own `View`. On the web
  it is the reverse: `apps/web/tests/rtl.test.tsx` **fails the build** if
  `styles.css` contains `padding-left`, `margin-right`, a bare `left:` or
  `right:`, `text-align: left`, or any `float`. The web stylesheet already
  uses `border-inline-start` and `padding-inline-start` and must go on doing
  so. Do not carry the phone's rule across. See section 9 for the two places
  where a physical direction is unavoidable and why those are allowed.

## 4. The design

### 4.1 One frame, not three

The opening is a single composed frame: **a room with an empty chair in it,
one line of type, and two ways through the same door.**

The role grid stops being the first screen. Its argument for existing is
good and is quoted here so the next session does not think it was
overlooked: a role that is listed and disabled and later stops saying
`בהכנה` reads as a promise kept, where a role that appears one day reads as
a surprise. That argument is right about *keeping* the roles visible and
wrong about *where*. An opening frame in which three of four options are
disabled teaches a new player, in the first second, that this product is
mostly unfinished. It is not: there are eleven authored cases. The roadmap
should be findable, not first.

So: the opening frame is the therapist's room, because it is the only room
with people in it. A quiet control under the two ways in leads to the role
list, which keeps all four and keeps the disabled ones. When a second role
gains cases, that control gains weight on its own, and the day the product
has three populated rooms the opening can become a choice of room without
anything else changing.

### 4.2 The first three seconds

Four beats, about one second in total, and then the screen stops moving.

| at | what | how long | curve | motion |
|---|---|---|---|---|
| 0ms | the floor and the chair | 260ms | `--ease-out` | opacity, and 8px up |
| 180ms | the title line and its subtitle | 320ms | `--ease-out` | opacity only |
| 520ms | the primary way in | 240ms | `--ease-out` | opacity, and 6px up |
| 580ms | the secondary way in | 240ms | `--ease-out` | opacity, and 6px up |
| 760ms | the fiction line | 240ms | `--ease-out` | opacity only |
| ~1000ms | **nothing moves** | | | |

`--ease-out` is `cubic-bezier(0.23, 1, 0.32, 1)`. Not the browser's
`ease-out`, which is weak enough that a 260ms rise reads as a 260ms delay
rather than as an arrival.

The reasoning, beat by beat:

- **The room arrives before the words.** By the time the title fades in, the
  chair is already there, so the words read as a caption on a place rather
  than as a loading screen that is about to be replaced.
- **The words do not move.** Everything else travels 6 to 8 pixels; the type
  only fades. Moving type is the single most common way an opening starts to
  feel like a marketing page, and a sentence that slides is a sentence you
  watch instead of read.
- **The two ways in are staggered by 60ms.** Practitioner guidance puts
  useful stagger at 30 to 80ms; 60 is the middle of it and it is the
  difference between "two buttons appeared" and "there are two of these, and
  this one first."
- **The disclaimer is last.** It is a statement about the thing you have
  just been shown. A disclaimer that paints before the product reads as a
  warning label on the software.
- **Then it stops.** No idle loop, no breathing gradient, no drifting light.
  This is the single most important instruction in the document and section
  4.7 argues it.

**Skippable from the first frame.** Any `pointerdown`, `Enter` or `Space`
during the sequence ends it immediately and leaves every element in its
final state. The opening is pleasant once and an obstacle on the fortieth
load, and the only thing that makes a motion of this length defensible is
that it can be cut short. This is also the one piece of game-side guidance
I found stated outright rather than inferred, in a developer's own spec for
an intro sequence: under fifteen seconds, and skippable from the very first
frame, because a beautiful intro you cannot skip becomes an obstacle on the
second visit.

### 4.3 The door

The press of the primary action does not navigate. It opens the door on the
same frame.

- The title, the two ways in and the fiction line fade out over 160ms.
- The light widens. A soft wedge of light along the start edge (the right)
  grows from nothing to about 38% of the frame over **620ms**, on
  `--ease-in-out` (`cubic-bezier(0.77, 0, 0.175, 1)`), because this is a
  thing moving on screen rather than a thing entering it.
- The person arrives into the chair: opacity 0 to 1 and `translateX(18px)`
  to 0, over 480ms starting at 140ms, on `--ease-out`.
- A contact shade under the chair grows in on the same 480ms.
- The referral sentence and the start button fade in at 260ms.
- The chair does not move by one pixel.

Several things about this are deliberate and will not survive a careless
build:

**The door is light, not a drawn door.** There is no door in the art, and
adding one would mean a second asset drawn in a different idiom from
`figure.ts`, and a swinging rectangle in SVG is a three-dimensional effect
with no perspective to support it. Light does the same job, costs one
gradient, and is the one depth technique that works in both colour schemes
(section 4.6).

**+18px is toward the start edge because the document is right-to-left.**
`translateX` is physical in every writing direction. In this app the start
edge is the right, so entering from it is a positive X. It also matches the
art: `figure.ts` draws every pose facing left, which its own comment calls
"forward on a right-to-left page." A person entering from the start edge is
a person arriving the way the drawing is already pointed.

**The door opens onto somebody already seated.** The figure kit draws seated
people only. There is no standing pose and no walk, and inventing one is new
art and out of scope. The motion is the light and the arrival, not a walk
cycle. This is the one thing in the whole design that would most improve if
somebody ever authored a standing pose, and it is named here so the next
session does not spend a day trying to fake it with transforms.

**Nothing is asynchronous.** `startBlindRun(cases, seed)` is a pure
function. The case is in hand before the first frame of the animation, so
there is no spinner, no skeleton and no "preparing your session." An opening
with no loading state in it is itself a quality signal, and it is free here.

**The chair must not move between the two frames.** This is the thing most
likely to go wrong. Today the doorway lives inside `Session`, which mounts
after `caseId` is set, so the real build will cross a remount at exactly the
moment the eye is watching the chair. If the chair is at the same
coordinates and the same rendered size on both sides and both paint in the
same frame, the eye sees a door opening. If it is off by eight pixels, the
eye sees a cut. In the sketch, the chair and the person are two SVGs stacked
in one box on the same cropped viewBox, which makes them registered by
construction; the build should do the same thing, and should check it by
screenshotting both states and diffing rather than by looking.

### 4.4 Blind or choose, without becoming a menu

Two controls, and they are deliberately unequal.

- **Primary, filled:** `פתח את הדלת` ("open the door"). This calls
  `startBlindRun(casesForRole(CASES, roleId), Math.random())` and opens the
  door on a stranger.
- **Secondary, ghost:** `לבחור מי נכנס` ("choose who comes in"). This goes
  to the roster, which is today's `Picker` screen, and choosing there opens
  the same door on the same frame with the same animation.

Both sentences name the same door, which is the point: these are two ways
through one thing rather than two items on a list. A menu is a set of
alternatives; this is a decision about how much you want to know.

Why blind is primary: it is the game, and choosing is the study aid. A
student revising a particular presentation wants the roster, and should have
it one press away and never have to defend the choice. A player meeting this
product for the first time should meet a stranger, because that is the
experience the engine was extended to provide and nothing currently offers
it.

**The primary button is ink, not accent.** The accent is the player's own
trace in this interface and is spent on nothing else; that rule is written
into the registry and honoured across both apps. A filled button therefore
takes `--fg` with `--bg` on it, which is the inverse of the body pair and so
is legible by construction in all four theme-and-scheme combinations without
a new token or a new contrast assertion. The phone settled this already and
its handover states it: buttons are ink, not accent. This also closes a gap
between the two apps rather than opening one.

The wording above is a proposal. The Hebrew is the owner's and he should
overrule any of it. What is not a proposal is the shape: one filled
primary, one ghost secondary, both naming the door, and no third option on
this frame.

The title line I am proposing is `מישהו מחכה בחוץ` ("somebody is waiting
outside") with a quieter second line naming the shape of what is about to
happen (`שש פגישות, או אחת. אתה מגלה מי זה כשהוא נכנס.`). The first line is
the anticipation device stated in three words; the second is the honest
frame, and it is honest about both paths rather than only the blind one.

### 4.5 Where the disclaimer lives

`בדיה. לא כלי הדרכה קליני.` stays a line of type on the opening frame, in
the normal flow, directly under the two ways in, as the quietest type on the
screen. It is not a footer, not a modal, not behind an info icon, and not a
badge.

The reasoning:

- It must be on the first screen, before any choice. That is what it is
  for, and the app has said so on its first screen since it had one.
- A modal is dismissible and is therefore dismissed, usually without being
  read. A footer is below the fold on a phone.
- It arrives last in the entrance for the reason in 4.2.
- It must be present in the skipped state and in the reduced-motion state,
  which it is, because both of those are the final frame rather than a
  shortened sequence.
- It stays on the roster screen too, which is what ships today. Two
  statements of it is correct: the roster is the screen with people on it.

One change: today it is `.fiction` with `--fg-quiet`, below a long
paragraph. On the composed frame it should be `--muted` at footnote size.
The frame has a hierarchy now and it should be at the bottom of it, which is
not the same as being hidden.

### 4.6 Depth, and why it cannot be a shadow

The research on this is unambiguous and it points somewhere this repository
cannot follow. The standard way to build depth is layered shadows under one
consistent light direction, with one broad soft layer and one tight dark
one. Two things here forbid it:

1. **`room`, the default theme, has `elevation: 'hairline'`, which emits
   `--card-shadow: none`.** A design that builds depth out of
   `var(--card-shadow)` has no depth at all in the theme most players will
   see, and would look correct only in `wellness`. This is not a bug in the
   registry; it is a stated position, and the comment on `Elevation` defends
   it.
2. **Shadows are close to invisible on a dark page.** Every source agrees,
   and the registry's own comment on `Elevation` says the same thing about
   `shadow` in dark mode: "nearly invisible on a dark page, which is a
   property of that choice rather than a bug in it."

So the opening builds depth out of light, which is the brief's own phrase
and also the only technique available:

- **A ground plane.** A band of `--sunken` across the bottom third with its
  top edge dissolved into transparency, so the room has a floor and no
  horizon line is drawn on it. In light schemes `--sunken` is barely
  distinguishable from `--bg` (the registry only asserts 1.03:1 between
  them), and that is right: a floor you can see is a floor you are looking
  at.
- **A wedge of light** along the start edge, which is the door.
- **A contact shade** under the chair, which is the only thing in the
  composition saying the chair has weight and is standing on the floor
  rather than floating on the page.
- **Value and scale.** The figure is the largest and highest-contrast thing
  on the screen and the only coloured thing on it, which the registry
  already guarantees by giving the figure its own palette outside the
  monochrome interface one.

In the dark schemes the first and third of those invert in character: the
glow is a low-alpha warm or cool light that reads *because* it sits on
something dark, and the shade goes nearly to black. That asymmetry is the
whole technique, and it is why these are two tokens with per-scheme values
rather than one opacity.

### 4.7 Motion rules

Six rules, each with the reason, because the next session will have to
decide things this document did not anticipate.

1. **One thing moves at a time.** The entrance is four beats, not four
   simultaneous fades. Simultaneity is what makes motion read as a page
   loading; sequence is what makes it read as choreography.
2. **Nothing loops.** No idle animation, no breathing chair, no drifting
   gradient, no cursor parallax. This is the line between this product and a
   wellness app, and it is also the line between a composed frame and a
   screensaver. An ambient loop is the product in Calm; here it is a thing
   the player watches instead of looking through. After one second the
   screen is still, and stillness before a conversation about someone's
   distress is the correct tone, not an absence of polish.
3. **Every motion resolves to a state that is also the still state.** This
   is already the house rule: the reduced-motion block at the foot of
   `styles.css` argues it for the existing transitions, and the opening
   extends it rather than inventing anything.
4. **Amplitude stays small.** 6 to 8px of travel, nothing rotates, nothing
   overshoots, nothing bounces. Spring bounce is for drag and for playful
   interactions; this is neither.
5. **Real curves, and never `ease-in`.** `--ease-out` for anything entering,
   `--ease-in-out` for the door. `ease-in` delays the moment the player is
   watching, which is the opposite of what any of this is for.
6. **The existing `Button.tsx` press behaviour does not change.** One pixel
   down and one step into the page, argued in a comment in `styles.css`.
   Practitioner guidance would say `scale(0.97)` at 160ms; this app already
   made a defensible choice and consistency with the rest of the app is
   worth more than the better default. The gloss must not be bought by
   making the opening's buttons special.

Durations, with the one that needs defending: everything in the entrance is
240 to 320ms, which is inside the usual ceiling of 300ms for interface
motion. The door is 620ms, which is over the usual "500ms feels slow"
threshold. That threshold is about motion a user waits through on the way to
a task. The door is not on the way to the content; it *is* the content, it
happens once per run, and it is skippable. Games spend seconds on a door.
620ms is what a door takes.

### 4.8 Typography

One decision, and it is the only new type in the app:

- The opening line at **2.25rem**, `line-height: 1.4`, `font-weight:
  var(--weight-hero)`, `text-wrap: balance`, measure capped around 34ch.
  Nothing else in the web build uses the `hero` weight, which the registry
  already emits as `--weight-hero` for both themes. No new token.
- 1.4 and not 1.3 because `DISPLAY_LEADING` in the registry is 1.4, and
  Hebrew sets a solid band at full x-height with no ascenders or
  descenders.

**A small inconsistency found on the way, which the build session may as
well fix:** `styles.css` sets `h1 { line-height: 1.3 }`, which contradicts
the registry's own `DISPLAY_LEADING = 1.4` and the argument written above
it. It is one character and it is the kind of thing the project's own tests
would catch if leading were themeable, which it is deliberately not.

No letter-spacing, no uppercase, no italic anywhere near this. Those are
banned by the type system in the registry and by `css.test.ts` on the web,
and the ban is the good kind: there is no field to put them in.

### 4.9 Reduced motion

Not the sequence with the durations set to zero, and not the sequence
removed. The guidance is that reduced motion means fewer and gentler
animations rather than none, and that what should go is position change
rather than everything.

So:

- **The entrance** collapses to one 200ms opacity fade of the whole composed
  frame. All travel is removed. There is no stagger, because stagger is
  time and time is what a person who asked for less motion is asking for
  less of.
- **The door still opens**, as a 200ms crossfade: the empty chair becomes
  the occupied chair, the light is simply there at its final width, nothing
  translates. The door stays because "somebody came in" is information, and
  removing it would mean a reduced-motion player gets a cut where everybody
  else gets an event.
- **The still version is a defined frame, not a disabled one.** Every one of
  the composed states in this document is reachable with no animation at
  all; that is the test. If a state only exists partway through a keyframe,
  it is wrong.

The sketch carries a checkbox that forces this on, because the OS setting is
not something you can flip while looking at a page.

### 4.10 The crisis note, and the fold

`CrisisNote` stays exactly where it is: below the opening, in the same
scroll, above the theme picker. It is below the fold today and it will be
below the fold after this, so nothing regresses.

But the composed frame must not be `100svh`. **Make it `min-block-size:
88svh.`** A frame that exactly fills the viewport hides what is under it,
and what is under it here is a list of numbers somebody might need. Twelve
percent is enough that the rule above the crisis block is visible without a
scroll cue. `svh` and not `vh` so a phone's collapsing browser chrome does
not push it off.

---

## 5. Tokens

### 5.1 Two new palette keys

The registry cannot currently express translucency. `--pressed` is the only
`rgba()` in it, and `packages/design/tests/css.test.ts` forbids the web
stylesheet from writing `rgba(`, `hsla(`, `color-mix()` or any colour
literal of its own. So a wash, a glow, a scrim or a contact shadow cannot be
built at all today. Everything in section 4.6 needs exactly two values:

| key | what it is | where it is used |
|---|---|---|
| `glow` | the light a door lets in | the wedge at the start edge |
| `shade` | the absence of light under a thing with weight | the contact shade under the chair |

**Adding them is cheap, and this was checked rather than assumed:**

- `css.ts` emits a custom property for every key of `Palette` by walking
  `Object.keys(palette)`, so `--glow` and `--shade` appear with no change to
  the emitter.
- `definedProperties()` derives from the same walk, so the stylesheet is
  allowed to ask for them with no change to the test.
- `themes.test.ts` derives its required key set from the default theme's
  light palette and asserts every palette has the same keys, so adding the
  pair to all four palettes passes. Its per-key format assertion is
  `/^(#[0-9a-f]{6}|rgba\()/`, which already admits `rgba(`.
- No contrast assertion touches them, and none should: they are light and
  shadow, not ink.

So the whole change is two lines on the `Palette` type with their doc
comments, and two values in each of four palettes.

Proposed starting values, which are in the sketch and were looked at in all
four combinations:

| | `glow` | `shade` |
|---|---|---|
| room / light | `rgba(255, 250, 240, 0.85)` | `rgba(21, 19, 15, 0.10)` |
| room / dark | `rgba(255, 240, 214, 0.10)` | `rgba(0, 0, 0, 0.45)` |
| wellness / light | `rgba(255, 255, 255, 0.90)` | `rgba(26, 26, 46, 0.10)` |
| wellness / dark | `rgba(220, 212, 255, 0.10)` | `rgba(0, 0, 0, 0.50)` |

The dark values are the ones to re-judge on a real screen. In the sketch the
dark glow is present but faint, and faint may be exactly right or may be one
step too far; that is a judgement the owner should make with his own eyes
rather than one I should make from a screenshot.

### 5.2 Motion tokens, and the test that will stop you

The opening needs four names:

```css
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
--dur-beat: 260ms;
--dur-door: 620ms;
```

**`packages/design/tests/css.test.ts` will fail on these as written.** The
test asserts that every `var(--x)` in `styles.css` is a property the
registry emits, with one exemption: `const OWN_PROPERTIES =
/^--space-[1-6]$/`. A `--ease-out` defined in the stylesheet and used
through `var()` lands in the "asks only for properties the registry defines"
failure.

There are two ways out and I am prescribing the first:

1. **Widen `OWN_PROPERTIES` and say why**, to something like
   `/^--(space-[1-6]|ease-[a-z-]+|dur-[a-z-]+)$/`.
2. Put motion in the registry as a `motion` field on `ThemeDefinition`.

The argument for the first. The registry's line is that a theme owns taste
but does not own anything that is a property of the medium or of the script:
leading, tracking, case and slant are withheld because they are facts about
Hebrew rather than preferences. Durations belong on the same side of that
line for two reasons. They are a property of human perception and of the
reduced-motion contract rather than of a palette; and sharing them between
the phone and the web would repeat exactly the mistake that type sizes were
kept out of the registry to avoid, since 8px of travel over 260ms on a phone
at arm's length is not the same gesture as 8px on a monitor. The registry's
own comment in `css.ts` makes that argument about sizes already, and this is
the same argument about time.

Whichever way the build session goes, it should write the reason into the
test file next to the regex, because `OWN_PROPERTIES` is currently a
one-line exemption whose justification is two paragraphs away.

### 5.3 One thing the figure kit needs

`figureShapes(character, posture)` always draws the chair with somebody in
it. The opening needs the chair alone.

The chair is already a constant: the comment in `figure.ts` says it is "the
same in every posture on purpose." And it separates cleanly, which was
checked, not assumed: of the 29 shapes `figureShapes('itay', 'settled')`
returns, exactly 4 have the `chair` tone as their fill or stroke, and
filtering on that tone produces a complete and correct empty chair. The
sketch draws it that way and it is in the screenshots.

So this is an extraction rather than new art: export `chairShapes()` from
`packages/design/src/figure.ts`, have `figureShapes()` call it, and give the
test suite the obvious assertion that the two agree.

The opening also wants the figure cropped rather than letterboxed.
`FIGURE_VIEWBOX` is square so a figure can sit in a square slot on a card,
and on a card the margin is right. On the opening frame the figure is the
subject, not a thumbnail. The sketch crops both the chair and the person to
`viewBox="16 14 70 82"`, identically, which is what keeps them registered.
In the real build that should be an optional prop on `<Figure>` rather than
a second set of coordinates anywhere.

---

## 6. What the build touches

A map, so the next session does not have to find these.

| file | what changes |
|---|---|
| `apps/web/src/ui/App.tsx` | a new opening component before `RolePicker`; `RolePicker` demoted to a second screen; `startBlindRun` wired to the primary action; the drawn case handed to `Session` through the existing `initial` prop, exactly as `Resume` already does |
| `apps/web/src/ui/styles.css` | the room, the light, the floor, the shade, the hero line, the choreography, the reduced-motion block |
| `apps/web/src/ui/Button.tsx` | a fifth variant, `ink`, with the argument for it written where the other four are argued |
| `packages/design/src/themes.ts` | `glow` and `shade` on `Palette`, and eight values |
| `packages/design/src/figure.ts` | `chairShapes()` |
| `packages/design/tests/css.test.ts` | `OWN_PROPERTIES` widened, with the reason |
| `apps/web/tests/` | see below |

`Session` already accepts `initial` and its initialiser is `initial ??
initGame(...)`, so a state handed in by `startBlindRun` is used verbatim and
`blind` is not recomputed. `Resume` already takes that path.

**One gotcha on it.** `App` gives `Session` a different React key for a
resumed run than for a fresh one, because the reducer's initial state is
computed once per mount. A blind run needs its own key for the same reason:
two blind draws that land
on the same patient would otherwise reuse the first mount and silently
replay the first run's state. Give the drawn run a key that changes per
draw.

**Tests worth writing**, in the spirit of the ones already there, which tend
to assert the contract rather than the pixel:

- The opening renders the fiction line before any choice is available.
- The opening offers both ways in, and the blind one opens a run with
  `state.blind === true`.
- The crisis note is still in the document on the first screen.
- The disabled roles are still listed somewhere reachable from the first
  screen, which is the promise section 4.1 moved rather than dropped.
- `chairShapes()` and `figureShapes()` agree about the chair.

---

## 7. What I considered and rejected

**A drawn door that swings open.** It is a second art asset in a different
idiom from `figure.ts`, and a rotating rectangle in SVG is a
three-dimensional effect with no perspective behind it. Light does the same
job with one gradient and no new art, and light is also the only depth
technique that survives both colour schemes.

**An ambient loop: a breathing gradient, a slow drift, Calm's ocean.** This
is the single most tempting move and it is the wrong one. In a meditation
app the loop is the product. Here it is a thing the player watches instead
of looking through, and it would make the screen feel like a wellness app
rather than like a game, which is the opposite of the brief. Section 4.7
rule 2.

**Sound.** The cheapest gloss available and the wrong one. There is no audio
anywhere in the repository, and an unprompted sound on a page about distress
is hostile.

**A photograph, a stock illustration, or a 3D room.** Licence risk, and the
figure kit's own rule that nothing it draws may be mistaken for a photograph
of a real person. A photographic room next to a flat-tone line drawing would
also look like two products.

**Pointer parallax on the room.** The canonical "this feels expensive"
trick, and it fails twice here: it makes the room follow the player, which
is exactly what a room should not do, and it does nothing at all on touch.

**A "press any key to begin" gate before the choice.** A click that buys
nothing, and the brief's own point is that a title screen should lead into
the first action rather than sit in front of it.

**Keeping the role grid as the opening screen.** Argued in 4.1: three of
four disabled is the wrong first fact about this product.

**A full-bleed `100svh` hero.** Argued in 4.10: it hides the crisis numbers.

**Hiding the disclaimer behind an info control.** Argued in 4.5.

**The View Transitions API for the door.** It would make the door depend on
a navigation, and the whole design rests on the door *not* being a
navigation. Worth reaching for only if the chair ever genuinely has to move
between two different layouts, which in this design it does not.

**Putting the player in the frame instead: your chair, you sit down, the
stranger arrives opposite.** Rejected because it centres the player in a
game about somebody else, and because the blind intake already made "a
stranger arrives" the strongest fact the product owns. `card-doorway` was in
the stylesheet before anybody decided on the metaphor, which is usually a
sign the metaphor was already true.

---

## 8. What I deliberately left to the build session

- **The Hebrew.** Every string here is a proposal. The owner writes the
  Hebrew and should overrule any of it; what is not negotiable is the shape
  in 4.4, which is one filled primary and one ghost secondary, both naming
  the same door.
- **The dark `glow` values.** Section 5.1. They need a real screen.
- **Whether the opening frame carries the theme picker.** It sits under the
  crisis note today and I did not move it, but a composed opening is a good
  place to notice that a theme control on the first screen is a slightly odd
  thing for a game to have. Not my call to make in a document the owner has
  not read yet.
- **The phone.** Nothing in here is phone-specific and the third session
  will have to re-derive the layout anyway, because the phone cannot use CSS
  logical properties (section 3) and will need `flexDirection:
  'row-reverse'` for the light's anchoring. The choreography, the durations,
  the curves, the two tokens and the reduced-motion contract all port
  directly; `useReduceMotion` already exists in `apps/mobile/src/motion.ts`.
- **Exact pixel values for the seat box.** The sketch uses `min(300px,
  62vw)`, which looked right at 1024 wide and was not tested on a phone
  viewport.
- **Whether the roster should get the same room treatment.** It currently
  gets the entrance stagger and nothing else. There is a better version of
  that screen where the cards are people waiting in a room rather than a
  grid, and it is a separate piece of work.

---

## 9. The two physical directions, and why they are allowed

`apps/web/tests/rtl.test.tsx` forbids physical edges in the stylesheet, and
the opening complies: the light is anchored with `inset-inline-start`, the
floor with `inset-inline`, everything else with the logical properties the
file already uses.

Two values in this design are physical and cannot be otherwise:

1. `linear-gradient(to left, var(--glow), transparent)`. CSS gradients have
   no logical direction. `to left` here means "away from the start edge,"
   which in this app is always true, because `index.html` is `dir="rtl"` and
   there is no left-to-right build of this product.
2. `transform: translateX(18px)` for the arriving figure. `translateX` is
   physical in every writing direction; positive is toward the start edge
   here, for the same reason.

Neither trips the test, because the test matches declarations
(`/(?:^|[;{\s])(?:left|right)\s*:/`) and neither of these is a `left:`
declaration. That means the test will not catch them if somebody later makes
the app bidirectional, so both should carry a comment saying so. One
sentence, stated once, in the place a reader will be standing.

---

## 10. Sources

Technique was taken from these; nothing was copied, and no asset from any of
them is in this repository.

- Emil Kowalski, [Great animations](https://emilkowal.ski/ui/great-animations),
  and the [animation review standards](https://raw.githubusercontent.com/emilkowalski/skills/main/skills/review-animations/STANDARDS.md)
  from the same author. Source of the curve values, the 30 to 80ms stagger
  range, the "never `ease-in` on UI" rule, the sub-300ms ceiling, the
  "springs only for drag and for alive elements" line, and the
  reduced-motion position that fewer and gentler beats none.
- [Material Design: light and shadows](https://material.io/design/environment/light-shadows.html)
  and [motion duration and easing](https://m1.material.io/motion/duration-easing.html),
  for key light versus ambient light and for asymmetric acceleration.
- [Windows 11 layering and elevation](https://learn.microsoft.com/en-ie/windows/apps/design/signature-experiences/layering)
  and [Shopify Polaris on depth](https://polaris.shopify.com/design/depth/creating-depth),
  for layered shadow under one light direction, and for the point that
  shadows fail on dark grounds and an edge of light replaces them.
- [Diegetic interface](https://www.gamedeveloper.com/design/diegesis-and-designing-for-immersion)
  on Game Developer, and [the TV Tropes catalogue of them](https://tvtropes.org/pmwiki/pmwiki.php/Main/DiegeticInterface),
  for the argument that a menu can be a place, and for the honest list of
  what that costs: legibility at in-world scale, and production expense,
  which is why this design uses the art that already exists.
- [Video game title screens as storytelling](https://www.destructoid.com/welcome-to-the-game-world-how-video-game-title-screens-tell-their-own-stories/)
  and [an anatomy of visual novel title screens](https://forums.fuwanovel.moe/blogs/entry/4131-multiple-title-screens-%E2%80%93-an-anatomy-of-visual-novels/),
  for the point that a title screen sets tone before a word is read.
- The "skippable from the very first frame" rule in 4.2 is from a developer's
  own intro-sequence spec, [here](https://github.com/h4nz2/Astrolabe/issues/30),
  and is one developer's position rather than an industry standard. It is
  quoted because the argument is good, not because of where it was found.

**On Laura specifically:** I could not verify anything about Laura AI's
actual first screen. The only thing in this repository that names it is one
line in `apps/mobile/DESIGN_SYSTEM.md` listing it alongside Calm and
Headspace, and searching found no design review or case study of its
onboarding. So nothing in this document is derived from Laura; what is
derived from that family of apps is the amplitude argument in section 2,
which holds for Calm and Headspace, whose behaviour is documented. If the
owner has the app on his phone, the one thing worth checking is whether its
first screen is composed or listed, because that is the axis section 2 says
matters.
