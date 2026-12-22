// The SDK's zod helper is typed against the v4 API, which this version of
// zod exposes on its own subpath. One instance, one set of types.
import { z } from 'zod/v4';
import type { Role } from '@therapy-sim/engine';

/**
 * Which room the request is from, as a validator.
 *
 * Both endpoints need this and neither should own it, so it lives here
 * rather than being written out twice. The two-step shape is on purpose:
 * `Record<Role, true>` is what makes the list exhaustive, so adding a fifth
 * role to the engine fails to compile here (a missing key) instead of
 * quietly giving that role a 400 on every turn. A hand-written
 * `z.enum(['therapist', ...])` would have compiled happily and been wrong.
 *
 * The cast is the part a reader should check: `Object.keys` loses the key
 * type, and zod wants a non-empty tuple. The `Record` above is the proof
 * that what comes back is exactly the four role ids.
 */
const EVERY_ROLE: Record<Role, true> = {
  therapist: true,
  teacher: true,
  coach: true,
  facilitator: true,
};

export const ROLE_ENUM = z.enum(Object.keys(EVERY_ROLE) as [Role, ...Role[]]);

/** Every role id, for the places that need the list rather than the schema. */
export const ROLE_IDS = Object.keys(EVERY_ROLE) as Role[];
