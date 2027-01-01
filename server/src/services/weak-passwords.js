// Паролі, які пробують першими. Повний список не потрібен: решту зупиняють
// ліміти спроб
const COMMON = new Set(
  `12345678 123456789 1234567890 0123456789 87654321 987654321 0987654321
  11223344 12341234 123123123 12344321 147258369 1q2w3e4r 1q2w3e4r5t q1w2e3r4
  1qaz2wsx zaq12wsx qazwsxedc qwer1234 qwe123qwe 123qweasd asdf1234 abc12345
  abcd1234 a1b2c3d4 1234qwer passw0rd p@ssw0rd p@ssword trustno1 zxcvbnm123`
    .trim()
    .split(/\s+/)
);

// Слово, до якого зазвичай дописують цифри: password2026!
const WORDS = new Set(
  `password passwort parol qwerty qwertyui qwertyuiop qwertz azerty asdfgh
  asdfghjkl zxcvbnm letmein welcome iloveyou sunshine princess football baseball
  superman batman dragon monkey master shadow computer internet admin
  administrator changeme secret water watertracker trackerofwater`
    .trim()
    .split(/\s+/)
);

// Слово без дописаних у кінці цифр і знаків
const toWord = text => text.replace(/[^\p{L}]+$/u, '');

export const isWeakPassword = (password, email) => {
  const text = password.toLowerCase();
  const word = toWord(text);
  const name = email.split('@')[0];
  return Boolean(
    new Set(text).size < 4 || // aaaaaaaa, 12121212
    COMMON.has(text) ||
    WORDS.has(word) ||
    text === email ||
    text === name ||
    (word && word === toWord(name)) // pavel1990 для pavel@mail.com
  );
};
