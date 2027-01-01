import * as SecureStore from 'expo-secure-store';

// Захищене сховище телефона: Keychain на iPhone, Keystore на Android
export const readItem = key => SecureStore.getItemAsync(key).catch(() => null);
// THIS_DEVICE_ONLY: ключ входу не потрапляє в резервну копію iPhone
export const saveItem = (key, value) =>
  SecureStore.setItemAsync(key, value, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
export const removeItem = key => SecureStore.deleteItemAsync(key);
