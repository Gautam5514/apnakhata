import * as SecureStore from 'expo-secure-store';

const KEY = 'saakh.pin';

export const readRecord = async () => JSON.parse((await SecureStore.getItemAsync(KEY)) || 'null');
export const writeRecord = (record) => SecureStore.setItemAsync(KEY, JSON.stringify(record));
export const removeRecord = () => SecureStore.deleteItemAsync(KEY);
