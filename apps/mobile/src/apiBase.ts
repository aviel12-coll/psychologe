import Constants from 'expo-constants';

/**
 * Where this build should look for the classifier.
 *
 * The trap here is that `localhost` on a phone is the phone. A dev server
 * running on the laptop is simply not there, and the app would fall back to
 * the offline classifier forever without reporting anything — the failure is
 * silent by design, which is what makes it worth solving properly rather
 * than pasting in an IP address by hand every time the router hands out a
 * new one.
 *
 * In development Expo already knows the laptop's address on the network,
 * because that is how it served this bundle. Borrow it and swap the port.
 */

/** The port the web app's dev server, and its API routes, listen on. */
const DEV_API_PORT = 5175;

export function resolveApiBase(): string {
  const configured = Constants.expoConfig?.extra?.apiBase;
  if (typeof configured === 'string' && configured && !configured.includes('localhost')) {
    return configured;
  }

  // e.g. "192.168.1.14:8081" — the machine that served this bundle.
  const hostUri = Constants.expoConfig?.hostUri;
  const host = typeof hostUri === 'string' ? hostUri.split(':')[0] : undefined;
  if (host) return `http://${host}:${DEV_API_PORT}`;

  // Nothing to talk to; the classifier stays on its offline path.
  return '';
}
