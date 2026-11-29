/** Address of the hosted Google sign-in page (see backend/hosting/signin.js). */
export const googleSignInUrl = (authDomain, back, state) =>
  `https://${authDomain}/signin.html?return=${encodeURIComponent(back)}&state=${encodeURIComponent(state)}`;

/**
 * Reads the address the sign-in page sent the person back to.
 * Returns the ID token, or null when sign-in failed or the reply is not for this request.
 */
export function readGoogleReply(url, state) {
  const at = String(url).indexOf('#');
  if (at < 0) return null;
  const reply = {};
  for (const pair of String(url).slice(at + 1).split('&')) {
    const [key, value = ''] = pair.split('=');
    try {
      reply[key] = decodeURIComponent(value);
    } catch {
      return null;
    }
  }
  if (!state || reply.state !== state) return null;
  return /^[\w-]+\.[\w-]+\.[\w-]+$/.test(reply.id_token || '') ? reply.id_token : null;
}

/** How a signed-in person or a staff member is shown: their number, else their Google address. */
export const personLabel = (person) => (person?.phone ? `+${person.phone}` : person?.email || person?.name || '');
