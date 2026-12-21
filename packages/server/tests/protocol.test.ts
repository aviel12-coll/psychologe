import { describe, expect, it } from 'vitest';
import { DEVICE_HEADER, isValidDeviceId } from '../protocol';
import {
  DEVICE_HEADER as ENGINE_DEVICE_HEADER,
  apiHeaders,
  getDeviceId,
} from '../../engine/src/engine/input/config';

/**
 * The one constant that exists twice.
 *
 * `DEVICE_HEADER` is declared in `packages/server/protocol.ts` and again in
 * `packages/engine/src/engine/input/config.ts`, and both files say in a
 * comment that they are kept in step by hand. That is not laziness: the engine
 * is a pure reducer that must not depend on the server, and importing the
 * server from it would break the C++ port and the Expo build long before it
 * broke anything here.
 *
 * But a comment is not a check. Change one of the two and everything still
 * compiles, every existing test still passes, and the failure arrives as the
 * server answering `missing_device_id` to a client that is sending the id
 * under a name nobody reads, which looks like a quota bug, or a CORS bug, or
 * anything but a typo. This file is the check the comment was asking for.
 *
 * A test may import across the boundary the engine may not. Nothing here ships
 * in either bundle, and the whole point is to stand with a foot on each side.
 */

describe('the two halves of the wire contract', () => {
  it('agree on the header the device id travels in', () => {
    expect(ENGINE_DEVICE_HEADER).toBe(DEVICE_HEADER);
  });

  it('agree on it in lower case, which is what the transports compare', () => {
    // Node lower-cases incoming header names, and `vite.config.ts` indexes
    // `req.headers` with this constant directly. An upper-case character in
    // either copy would read as absent on the dev server and present on the
    // Worker: a difference between development and production, in the one
    // file whose job is to have none.
    expect(DEVICE_HEADER).toBe(DEVICE_HEADER.toLowerCase());
    expect(ENGINE_DEVICE_HEADER).toBe(ENGINE_DEVICE_HEADER.toLowerCase());
  });

  it('puts the id where the server reads it', () => {
    // One level deeper than the constant: the client builds its headers from
    // its own copy, so this fails if `apiHeaders` ever stops using it.
    const headers = apiHeaders();
    expect(headers[DEVICE_HEADER]).toBeTypeOf('string');
    expect(headers[DEVICE_HEADER]).not.toBe('');
  });

  it('generates an id the server will accept', () => {
    // The other half of the same contract, and the one a renamed header would
    // not catch: the engine invents the id and the server validates it against
    // a regex neither file shares. A UUID passes only because hyphens are in
    // the character class, which is easy to tighten by accident.
    expect(isValidDeviceId(getDeviceId())).toBe(true);
  });

  it('generates a stable id, so a reload does not buy a fresh allowance', () => {
    expect(getDeviceId()).toBe(getDeviceId());
  });
});
