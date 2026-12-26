import * as SecureStore from 'expo-secure-store';

// Захищене сховище телефона: Keychain на iPhone, Keystore на Android
export const readItem = key => SecureStore.getItemAsync(key).catch(() => null);
export const saveItem = (key, value) => SecureStore.setItemAsync(key, value);
export const removeItem = key => SecureStore.deleteItemAsync(key);
