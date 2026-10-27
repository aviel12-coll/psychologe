import { ApiClassifier } from './claude';
import { LocalClassifier } from './local';
import type { Classifier } from './types';

export * from './types';
export * from './config';
export { LocalClassifier } from './local';
export { ApiClassifier } from './claude';

/**
 * The API classifier already falls back to the local one per call, so this is
 * safe with or without a key — the app simply gets smarter when a key is
 * present, with no code change.
 */
export function createClassifier(opts: { local?: boolean } = {}): Classifier {
  return opts.local ? new LocalClassifier() : new ApiClassifier();
}
