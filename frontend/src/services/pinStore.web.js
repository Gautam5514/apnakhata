/** Web preview only: SecureStore does not exist in browsers. */
const KEY = 'saakh.pin';

export const readRecord = async () => JSON.parse(window.localStorage.getItem(KEY) || 'null');
export const writeRecord = async (record) => window.localStorage.setItem(KEY, JSON.stringify(record));
export const removeRecord = async () => window.localStorage.removeItem(KEY);
