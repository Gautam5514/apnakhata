import { googleSignInUrl, readGoogleReply } from '../domain/googleAuth';

const AUTH_DOMAIN = process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '';
const KEY = 'saakh.google';

export const googleAvailable = Boolean(AUTH_DOMAIN);

/**
 * The browser leaves this page for Google and comes back to /account with the reply
 * in the address. It is read once, as the app loads, before any screen changes the address.
 */
function capture() {
  if (typeof window === 'undefined') return null;
  let pending = null;
  try {
    pending = JSON.parse(window.sessionStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
  if (!pending || !window.location.hash.includes('state=')) return null;
  window.sessionStorage.removeItem(KEY);
  const idToken = readGoogleReply(window.location.href, pending.state);
  // The token must not stay in the address bar or the history.
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  return { idToken, server: pending.server };
}

let reply = capture();

/** `{ idToken, server }` when the app has just come back from Google; `idToken` is null if it failed. */
export function takeGoogleReply() {
  const taken = reply;
  reply = null;
  return taken;
}

/** Leaves for the sign-in page. `server` is remembered so the reply goes to the same server. */
export function askGoogle(server) {
  const state = window.crypto.randomUUID();
  window.sessionStorage.setItem(KEY, JSON.stringify({ state, server }));
  window.location.assign(googleSignInUrl(AUTH_DOMAIN, `${window.location.origin}/account`, state));
  return new Promise(() => {});
}
