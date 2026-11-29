import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { googleSignInUrl, readGoogleReply } from '../domain/googleAuth';
import { ApiError } from './api';

const AUTH_DOMAIN = process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '';

/** Google sign-in is offered only when a Firebase project is configured (frontend/.env). */
export const googleAvailable = Boolean(AUTH_DOMAIN);

/**
 * Opens Google sign-in in the system browser and waits for it to return to the app.
 * Resolves to a Firebase ID token, or null when the person closed the browser.
 */
export async function askGoogle() {
  const state = Crypto.randomUUID();
  const back = Linking.createURL('account');
  const result = await WebBrowser.openAuthSessionAsync(googleSignInUrl(AUTH_DOMAIN, back, state), back);
  if (result.type !== 'success') return null;
  const idToken = readGoogleReply(result.url, state);
  if (!idToken) throw new ApiError(0, 'google_failed');
  return idToken;
}

/** Only the web build leaves the page to sign in, so only it has a reply waiting at start-up. */
export const takeGoogleReply = () => null;
