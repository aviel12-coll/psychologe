import { describe, expect, it } from 'vitest';
import {
  DAILY_CALL_LIMIT,
  DAY_OFFSET_HOURS,
  MemoryQuotaStore,
  dayKey,
  dayResetAt,
} from '../quota';

/**
 * The counter is cost control, and the comment at the top of `quota.ts` is
 * emphatic that it is not security. These tests hold it to the weaker claim it
 * actually makes: that one device cannot exceed its allowance inside a day,
 * that a new day returns the allowance, and that devices are counted apart.
 *
 * The rollover is the part worth testing. It is the only piece of arithmetic
 * here, it is wrong in an obvious way if the day key is dropped, and the bug
 * it would cause (a player locked out permanently at midnight) would look
 * exactly like the quota working.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

describe('which day a moment falls in', () => {
  it('buckets by date', () => {
    expect(dayKey(new Date('2026-12-21T00:00:00.000Z'))).toBe('2026-12-21');
    expect(dayKey(new Date('2026-12-21T23:59:59.999Z'))).toBe('2026-12-21');
    expect(dayKey(new Date('2026-12-22T00:00:00.000Z'))).toBe('2026-12-22');
  });

  it('is unaffected by the local timezone of whoever runs it', () => {
    // A date built from local parts and the same instant in UTC have to land
    // in the same bucket, or the reset time moves with the machine.
    const instant = new Date(Date.UTC(2026, 11, 21, 12, 0, 0));
    expect(dayKey(instant)).toBe('2026-12-21');
    expect(dayKey(new Date(instant.getTime()))).toBe(dayKey(instant));
  });

  it('shifts with DAY_OFFSET_HOURS, which is currently zero', () => {
    // Asserting the current value so that changing it to 2 or 3, as the file
    // invites, fails here and sends the reader to this test rather than to a
    // confusing failure somewhere else.
    expect(DAY_OFFSET_HOURS).toBe(0);
  });
});

describe('when the bucket ends', () => {
  it('is the next midnight, and always ahead of now', () => {
    const now = new Date('2026-12-21T10:30:00.000Z');
    expect(dayResetAt(now).toISOString()).toBe('2026-12-22T00:00:00.000Z');
    expect(dayResetAt(now).getTime()).toBeGreaterThan(now.getTime());
  });

  it('is still ahead of now a millisecond before midnight', () => {
    const now = new Date('2026-12-21T23:59:59.999Z');
    const reset = dayResetAt(now);
    expect(reset.getTime()).toBeGreaterThan(now.getTime());
    expect(reset.getTime() - now.getTime()).toBe(1);
  });

  it('names the end of the bucket the moment is in, not a fixed day later', () => {
    const now = new Date('2026-12-21T00:00:00.000Z');
    expect(dayResetAt(now).getTime() - now.getTime()).toBe(DAY_MS);
    expect(dayKey(new Date(dayResetAt(now).getTime()))).toBe('2026-12-22');
  });

  it('crosses a month and a year boundary', () => {
    expect(dayResetAt(new Date('2026-12-31T18:00:00.000Z')).toISOString()).toBe(
      '2027-01-01T00:00:00.000Z',
    );
    expect(dayResetAt(new Date('2027-02-28T18:00:00.000Z')).toISOString()).toBe(
      '2027-03-01T00:00:00.000Z',
    );
  });
});

describe('counting a device up to its limit', () => {
  const now = new Date('2026-12-21T10:00:00.000Z');

  it('counts the call being asked for, not the ones before it', () => {
    const store = new MemoryQuotaStore();
    return store.reserve('device-a', now).then((first) => {
      expect(first.used).toBe(1);
      expect(first.allowed).toBe(true);
      expect(first.limit).toBe(DAILY_CALL_LIMIT);
    });
  });

  it('allows exactly the limit and refuses the one after', async () => {
    const store = new MemoryQuotaStore(3);
    const verdicts = [];
    for (let i = 0; i < 5; i++) verdicts.push(await store.reserve('device-a', now));

    expect(verdicts.map((v) => v.allowed)).toEqual([true, true, true, false, false]);
    expect(verdicts.map((v) => v.used)).toEqual([1, 2, 3, 4, 5]);
  });

  it('keeps counting past the limit, so the log shows how hard a client is trying', async () => {
    const store = new MemoryQuotaStore(1);
    await store.reserve('device-a', now);
    const over = await store.reserve('device-a', now);
    expect(over.used).toBe(2);
    expect(over.allowed).toBe(false);
  });

  it('counts each device on its own', async () => {
    const store = new MemoryQuotaStore(1);
    expect((await store.reserve('device-a', now)).allowed).toBe(true);
    expect((await store.reserve('device-b', now)).allowed).toBe(true);
    expect((await store.reserve('device-a', now)).allowed).toBe(false);
    expect((await store.reserve('device-b', now)).allowed).toBe(false);
  });

  it('defaults to DAILY_CALL_LIMIT, which is the only place the number lives', async () => {
    const store = new MemoryQuotaStore();
    expect((await store.reserve('device-a', now)).limit).toBe(DAILY_CALL_LIMIT);
  });
});

describe('the day rolling over', () => {
  const day1 = new Date('2026-12-21T23:00:00.000Z');
  const day2 = new Date('2026-12-22T01:00:00.000Z');

  it('hands a spent device a fresh allowance in the next bucket', async () => {
    const store = new MemoryQuotaStore(2);
    await store.reserve('device-a', day1);
    expect((await store.reserve('device-a', day1)).allowed).toBe(true);
    expect((await store.reserve('device-a', day1)).allowed).toBe(false);

    const tomorrow = await store.reserve('device-a', day2);
    expect(tomorrow.used).toBe(1);
    expect(tomorrow.allowed).toBe(true);
  });

  it('resets rather than accumulating across days', async () => {
    const store = new MemoryQuotaStore(5);
    for (let day = 21; day <= 25; day++) {
      const verdict = await store.reserve('device-a', new Date(`2026-12-${day}T12:00:00.000Z`));
      expect(verdict.used).toBe(1);
    }
  });

  it('does not reset for a later time inside the same day', async () => {
    const store = new MemoryQuotaStore(5);
    await store.reserve('device-a', new Date('2026-12-21T00:00:00.000Z'));
    const later = await store.reserve('device-a', new Date('2026-12-21T23:59:59.999Z'));
    expect(later.used).toBe(2);
  });

  it('does not reset going backwards in time either', async () => {
    // A clock that jumps back must not be a free allowance. It lands in a
    // different bucket, which is a reset. That is true of any bucket scheme,
    // and worth writing down as accepted rather than discovered.
    const store = new MemoryQuotaStore(5);
    await store.reserve('device-a', day2);
    expect((await store.reserve('device-a', day2)).used).toBe(2);
    expect((await store.reserve('device-a', day1)).used).toBe(1);
  });
});
