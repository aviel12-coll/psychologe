import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '../src/ui/Button';

/**
 * What a button promises, not what it looks like.
 *
 * Every test below is a sentence a player or a screen reader could say: I
 * pressed it and something happened, I pressed it and nothing did, I reached
 * it with the keyboard, it told me whether it was on. None of it asserts a
 * colour or a class name, because those are the part that is supposed to keep
 * changing — a snapshot of this markup would fail on every redesign and pass
 * through every regression that matters.
 */

// No globals are enabled for this run, so React Testing Library's automatic
// cleanup does not install itself. Unmounting by hand keeps each test from
// finding the previous test's button.
afterEach(cleanup);

describe('Button', () => {
  it('fires its handler when pressed', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>לומר</Button>);

    await user.click(screen.getByRole('button', { name: 'לומר' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not fire when disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        להתחייב על ההערכה
      </Button>,
    );

    const button = screen.getByRole('button');
    await user.click(button);

    expect(onClick).not.toHaveBeenCalled();
    expect(button).toHaveProperty('disabled', true);
  });

  /**
   * The composer's send button, while the classifier is answering.
   *
   * Busy is not disabled: the button stays in the tab order so a keyboard
   * player does not lose focus mid-turn, which means the click really does
   * reach the component and really does have to be swallowed there. That is
   * the whole reason this case has its own test.
   */
  it('does not fire when busy, and says so', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button busy onClick={onClick}>
        רגע...
      </Button>,
    );

    const button = screen.getByRole('button');
    await user.click(button);

    expect(onClick).not.toHaveBeenCalled();
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.getAttribute('aria-disabled')).toBe('true');
    // Still reachable — this is what separates busy from disabled.
    expect(button).toHaveProperty('disabled', false);
  });

  it('is not announced as busy when it is not', () => {
    render(<Button>לומר</Button>);

    expect(screen.getByRole('button').hasAttribute('aria-busy')).toBe(false);
  });

  // Enter and Space are the two keys a native button answers to, and the
  // whole reason this is a `<button>` and not a styled `<div>`. The test is
  // here so that staying a `<button>` is a decision the suite enforces.
  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('activates with %s from the keyboard', async (_name, key) => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>להתחיל</Button>);

    await user.tab();
    expect(screen.getByRole('button')).toBe(document.activeElement);

    await user.keyboard(key);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('ignores keyboard activation while busy', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button busy onClick={onClick}>
        רגע...
      </Button>,
    );

    await user.tab();
    await user.keyboard('{Enter}');

    expect(onClick).not.toHaveBeenCalled();
  });

  describe('the toggle variant', () => {
    it('reports its state through aria-pressed', () => {
      const { rerender } = render(
        <Button variant="toggle" pressed={false}>
          בינוני
        </Button>,
      );

      // `getByRole('button', { pressed })` only matches on the attribute, so
      // asking for the unpressed one is itself the assertion that the
      // attribute is present and false — not merely absent.
      expect(screen.getByRole('button', { pressed: false })).toBeTruthy();

      rerender(
        <Button variant="toggle" pressed>
          בינוני
        </Button>,
      );

      expect(screen.getByRole('button', { pressed: true })).toBeTruthy();
    });

    it('leaves aria-pressed off the variants that have no such state', () => {
      render(<Button variant="ghost">לסיים כאן</Button>);

      expect(screen.getByRole('button').hasAttribute('aria-pressed')).toBe(false);
    });
  });

  describe('type', () => {
    /**
     * The bug this prevents: a screen wraps a Button in a `<form>` and the
     * HTML default of `type="submit"` reloads the page instead of running
     * the handler. There is no form in the app today, which is exactly why
     * nothing else would catch it.
     */
    it('defaults to button, so a form is not submitted by accident', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
      const onClick = vi.fn();
      render(
        <form onSubmit={onSubmit}>
          <Button onClick={onClick}>לומר</Button>
        </form>,
      );

      expect(screen.getByRole('button').getAttribute('type')).toBe('button');

      await user.click(screen.getByRole('button'));

      expect(onClick).toHaveBeenCalledTimes(1);
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('forwards an explicit type', async () => {
      const user = userEvent.setup();
      const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
      render(
        <form onSubmit={onSubmit}>
          <Button type="submit">לשלוח</Button>
        </form>,
      );

      expect(screen.getByRole('button').getAttribute('type')).toBe('submit');

      await user.click(screen.getByRole('button'));

      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
  });

  it('forwards the attributes a caller may need', () => {
    render(
      <Button aria-label="לרשימת המקרים" data-testid="back" variant="ghost" size="sm">
        ←
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'לרשימת המקרים' });
    expect(button.getAttribute('data-testid')).toBe('back');
  });
});
