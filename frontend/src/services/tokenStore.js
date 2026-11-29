import * as SecureStore from 'expo-secure-store';

const KEY = 'saakh.session';

/** `{ token, url }`: a token is only ever sent to the server that issued it. */
export const readSession = async () => JSON.parse((await SecureStore.getItemAsync(KEY)) || 'null');
export const writeSession = (session) => SecureStore.setItemAsync(KEY, JSON.stringify(session));
export const clearSession = () => SecureStore.deleteItemAsync(KEY);
