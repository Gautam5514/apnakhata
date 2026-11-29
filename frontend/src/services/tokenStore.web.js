/** Web preview only: SecureStore does not exist in browsers. */
const KEY = 'saakh.session';

export const readSession = async () => JSON.parse(window.localStorage.getItem(KEY) || 'null');
export const writeSession = async (session) => window.localStorage.setItem(KEY, JSON.stringify(session));
export const clearSession = async () => window.localStorage.removeItem(KEY);
