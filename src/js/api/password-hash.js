// Тимчасово, до появи бекенда: акаунти живуть лише в цьому браузері.
// Справжній захист паролів — завдання сервера.
const ITERATIONS = 100000;

const toHex = bytes =>
  [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');

export const createSalt = () =>
  toHex(crypto.getRandomValues(new Uint8Array(16)));

export const hashPassword = async (password, salt) => {
  const data = new TextEncoder().encode(password);

  // crypto.subtle немає на http-адресах (наприклад, коли дивимось з телефона
  // через 192.168.x.x), тому там лишається проста контрольна сума
  if (!crypto.subtle) {
    let hash = 5381;
    for (const char of salt + password) {
      hash = (hash * 33) ^ char.codePointAt(0);
    }
    return `weak-${hash >>> 0}`;
  }

  const key = await crypto.subtle.importKey('raw', data, 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: new TextEncoder().encode(salt),
      iterations: ITERATIONS,
    },
    key,
    256
  );
  return toHex(bits);
};
