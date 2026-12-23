import type { ButtonHTMLAttributes, ReactNode } from 'react';

/**
 * The one way to make a button in the web build.
 *
 * Before this there were two: a bare `<button>` picking up element selectors,
 * plus whichever of `ghost` / `small` / `on` the call site remembered. Nothing
 * stopped a new screen from inventing a third, and `on` in particular was a
 * class the author had to keep in step with the state by hand, which is how
 * you end up with a pill that looks selected to a sighted player and reads as
 * unselected to a screen reader.
 *
 * So the states live on ARIA attributes and the stylesheet selects on those:
 * `aria-pressed` for the toggles, `aria-busy` for a turn in flight. There is
 * no way to paint a state here that assistive technology cannot see, because
 * the attribute that announces it is the same one that paints it.
 */

/**
 * The five shapes the app actually asks for. Not a general design system:
 * every one of these exists because a screen needs it, and when none of them
 * fits the right move is to argue for a sixth, not to pass `className`.
 *
 * - `case`: the case-picker cards, a block of mixed type you press.
 * - `action`: the plain forward action (להתחיל, לומר, להתחייב על ההערכה).
 * - `ghost`: stepping back or out, which should never compete with `action`.
 * - `toggle`: a pill that carries its own on/off state.
 * - `ink`: the one action on a screen that has exactly one.
 *
 * The fifth is the argument this file asks for. `action` and `ghost` are a
 * pair that works when the forward action is the obvious thing and the way
 * out is quiet, which is every screen inside a run. The opening frame is the
 * one screen where two ways forward sit side by side and are deliberately
 * unequal: a stranger behind the door, or the roster. An outlined `action`
 * next to a `ghost` states that difference too weakly to be read in the
 * second the frame is on screen before a player decides.
 *
 * It is filled with `fg` on `bg` and not with the accent, which is the part
 * worth keeping. The accent is the player's own trace in this interface and
 * is spent on nothing else, a rule the registry states and both apps honour;
 * the phone settled the same question the same way and calls its buttons
 * ink. The inverse of the body pair is also legible by construction in all
 * four theme-and-scheme combinations, so this variant needs no new token and
 * no new contrast assertion: `tests/themes.test.ts` already asserts
 * `contrast(bg, fg) >= 4.5` for exactly this.
 */
export type ButtonVariant = 'case' | 'action' | 'ghost' | 'toggle' | 'ink';

type NativeProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  /* Owned by this component: see the state notes below. */
  'aria-pressed' | 'aria-busy' | 'aria-disabled'
>;

type CommonProps = NativeProps & {
  children: ReactNode;
  /** `sm` is for a button that sits inside running text, not under it. */
  size?: 'md' | 'sm';
  /**
   * A turn is resolving: the composer is waiting on the classifier.
   *
   * Deliberately not `disabled`. A button that disables itself mid-press
   * drops out of the tab order and takes the keyboard focus with it, so a
   * keyboard player gets thrown back to the top of the document for the
   * second or two the network takes. `busy` keeps the button focusable and
   * announced, marks it `aria-busy`, and swallows the click instead.
   */
  busy?: boolean;
};

/**
 * `pressed` is required by `toggle` and forbidden to everything else, so the
 * compiler rejects both halves of the old bug: a toggle with no state, and a
 * plain action that was given one.
 */
type ButtonProps = CommonProps &
  (
    | { variant: 'toggle'; pressed: boolean }
    | { variant?: Exclude<ButtonVariant, 'toggle'>; pressed?: never }
  );

export function Button({
  variant = 'action',
  size = 'md',
  pressed,
  busy = false,
  disabled = false,
  /**
   * `button`, not the HTML default of `submit`.
   *
   * There is no form in the app today, which is exactly why this matters:
   * the first screen that wraps one of these in a `<form>` would otherwise
   * get a page reload instead of a handler, and the bug would look like the
   * handler being wrong.
   */
  type = 'button',
  className,
  onClick,
  ...rest
}: ButtonProps) {
  // Two reasons not to fire, one guard. `disabled` is also set as the real
  // attribute, so React never reaches the handler for that half; the guard is
  // what covers `busy`, which is only disabled to ARIA.
  const inert = busy || disabled;

  const classes = ['btn', `btn-${variant}`];
  if (size === 'sm') classes.push('btn-sm');
  if (className) classes.push(className);

  return (
    <button
      {...rest}
      type={type}
      className={classes.join(' ')}
      disabled={disabled}
      aria-disabled={inert || undefined}
      aria-busy={busy || undefined}
      // Only toggles have a pressed state to report. On anything else the
      // attribute would tell a screen-reader user this is a two-state control
      // when it is not.
      aria-pressed={variant === 'toggle' ? Boolean(pressed) : undefined}
      onClick={(event) => {
        if (inert) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
    />
  );
}
