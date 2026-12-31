/**
 * Which server this build talks to.
 *
 * This is four lines of logic that shipped wrong, and the reason it is a file
 * of its own is that `apps/mobile/tests` runs in plain node with no renderer:
 * a rule that lives inside `App.tsx` cannot be checked there, only grepped
 * for. The same argument that put `src/opening/choreography.ts` outside its
 * component applies here, and it applies harder, because the failure mode of
 * this particular rule is invisible.
 *
 * Nothing here imports `react-native` or `expo-constants`. The caller reads
 * `__DEV__` and `Constants.expoConfig` and passes them in, which is what makes
 * the release case testable at all: there is no way to make `__DEV__` false
 * inside a test run, but there is every way to pass `dev: false`.
 */

/** What the app knows about itself at startup. */
export type BuildFacts = {
  /**
   * React Native's `__DEV__`. False in a release bundle by construction, and
   * nothing in `app.json` can make it lie, which is why it is asked first.
   */
  dev: boolean;
  /**
   * `Constants.expoConfig.hostUri`: the packager that served this bundle.
   * Undefined in any build that was not served by one, which is every build
   * that could reach a phone through the App Store.
   */
  hostUri?: string | null;
  /** `extra.apiBase` from `app.json`, untrusted: it is hand-edited JSON. */
  apiBase?: unknown;
  /** `extra.devApiPort` from `app.json`. */
  devApiPort?: unknown;
};

/** The port a local `wrangler dev` listens on when `app.json` says nothing. */
export const DEFAULT_DEV_PORT = 5173;

/**
 * The base URL for API calls, or the empty string if this build has no server.
 *
 * The order of the two questions is the whole of this function, and it was the
 * wrong way round until a build for the store was attempted. It used to ask
 * "is a URL configured?" first, which reads as reasonable and is not: a
 * release build has no `hostUri`, so an unset `extra.apiBase` resolved to the
 * empty string, `apiUrl` produced a relative path, `fetch` under Hermes
 * rejected it, and `ApiClassifier` did exactly what it promises to do with a
 * failed call, which is fall back to the offline classifier and play on. The
 * app would have shipped, launched, and answered every turn with the dumb
 * classifier while looking entirely healthy. A silent downgrade is worse than
 * a crash: nobody files a bug about an app that works.
 *
 * So the question asked first is which kind of build this is, because that is
 * the one whose answer is actually known.
 *
 * A release build accepts `https` and nothing else. Not because http would
 * fail, but because this request carries a person's half of a therapy
 * conversation, and a stray `http://` in a shipped binary would send it in the
 * clear over every network the phone ever joins. There is no benign reason for
 * a store build to be configured that way, so the only safe reading of one is
 * that it is a mistake, and returning '' makes the mistake loud instead of
 * letting it leak. `tests/api-base.test.ts` is what stops a build from
 * reaching that state in the first place.
 */
export function resolveApiBase(build: BuildFacts): string {
  if (build.dev) {
    const host = typeof build.hostUri === 'string' ? build.hostUri.split(':')[0] : undefined;
    if (host) {
      const port =
        typeof build.devApiPort === 'number' && Number.isInteger(build.devApiPort)
          ? build.devApiPort
          : DEFAULT_DEV_PORT;
      // `localhost` on a phone is the phone. What is wanted is the development
      // machine's address on the network, which Expo already knows because the
      // phone just connected to it to fetch this bundle.
      return `http://${host}:${port}`;
    }
    // A dev build with no packager host (a simulator opened cold against a
    // production bundle, say) is better served by the configured server than
    // by nothing, so this falls through rather than returning early.
  }

  const configured = build.apiBase;
  return typeof configured === 'string' && configured.startsWith('https://') ? configured : '';
}
