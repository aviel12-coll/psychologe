/**
 * Where the classifier endpoints live.
 *
 * The web app talks to its own dev server on a relative path; the phone has
 * no server of its own and needs an absolute one. Rather than read an
 * environment variable — `import.meta.env` does not exist under Metro, and
 * reaching for it is what would break the iOS build — each app sets this
 * once at startup.
 */
let apiBase = '';

export function setApiBase(url: string): void {
  apiBase = url.replace(/\/$/, '');
}

export function apiUrl(path: string): string {
  return apiBase + path;
}
