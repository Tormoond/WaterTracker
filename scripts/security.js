/*
  Перевірка безпеки проєкту:
    npm run security        — код, секрети, залежності
    npm run security:live   — те саме і живий сайт
    npm run security -- --history   — ще й секрети у старих комітах
  Вихід із кодом 1, якщо знайдено помилку. Самі атаки — у server/test/security.test.js
*/
import { execFile } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const LIVE_URL = 'https://water-tracker-g3ut.onrender.com';
const args = new Set(process.argv.slice(2));

// Уразливості, які ми розглянули й свідомо лишили. Причини — у
// .claude/skills/security-audit/references/accepted-risks.md
const ACCEPTED_ADVISORIES = new Set([
  // css-what, domutils: приходять із react-native-svg. Розбирають лише наші
  // власні малюнки, а не те, що надіслав хтось чужий
  'GHSA-4x64-245j-54h4',
  'GHSA-2xp8-p559-r942',
  'GHSA-9j36-46c5-8qff',
  'GHSA-42h4-gpjh-8xhf',
  'GHSA-qx47-vpjg-465w',
  'GHSA-f3vc-4w2g-4762',
  'GHSA-5pwf-qwq7-cwxj',
  'GHSA-pvqx-4ghw-x6gp',
  'GHSA-67qx-9g9r-35qr',
  // minimatch: інструмент збірки Expo, у застосунок не потрапляє
  'GHSA-g3hv-75wg-m249',
  'GHSA-c859-jr93-m5j4',
]);

const problems = [];
const fail = text => problems.push(text);
const done = text => console.log(`  ✓ ${text}`);
const note = text => console.log(`  · ${text}`);

const git = async (...params) =>
  (
    await run('git', ['-c', 'core.quotepath=off', ...params], {
      cwd: ROOT,
      maxBuffer: 2 ** 30,
    })
  ).stdout;

// --- Секрети ---

const SECRETS = {
  'адреса бази або пошти з паролем':
    /\b(?:mongodb(?:\+srv)?|smtps?|postgres(?:ql)?|redis):\/\/[^\s:/@'"`]+:([^\s@'"`]+)@/g,
  'приватний ключ': /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/g,
  'ключ GitHub': /\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{30,}/g,
  'ключ AWS': /\bAKIA[0-9A-Z]{16}\b/g,
  'ключ Google': /\bAIza[0-9A-Za-z_-]{35}\b/g,
  'ключ Brevo': /\bx(?:smtp|key)sib-[a-f0-9]{30,}/g,
  'ключ API': /\bsk-[A-Za-z0-9_-]{30,}/g,
  'ключ Expo': /\bEXPO_TOKEN\s*[=:]\s*['"]?[A-Za-z0-9_-]{20,}/g,
};
// Зразки на кшталт USER:PASSWORD, а не справжні паролі
const isSample = value => /^<?[A-Z_]+>?$|^(?:password|pass|\*+)$/i.test(value);

const findSecrets = text =>
  Object.entries(SECRETS).flatMap(([name, pattern]) =>
    [...text.matchAll(pattern)]
      .filter(match => !(match[1] && isSample(match[1])))
      .map(match => ({ name, index: match.index }))
  );
const lineOf = (text, index) => text.slice(0, index).split('\n').length;

// Те, що вже в git, і те, що потрапить туди з наступним комітом
const readProject = async () => {
  const list = await git('ls-files', '-co', '--exclude-standard');
  return list
    .split('\n')
    .filter(path => path && existsSync(ROOT + path))
    .filter(path => statSync(ROOT + path).isFile())
    .map(path => ({ path, text: readFileSync(ROOT + path, 'utf8') }))
    .filter(({ text }) => !text.includes('\0')); // малюнки й шрифти
};

const checkSecrets = files => {
  const found = files.flatMap(({ path, text }) =>
    findSecrets(text).map(
      ({ name, index }) => `${path}:${lineOf(text, index)} — ${name}`
    )
  );
  const envs = files.filter(({ path }) =>
    /(?:^|\/)\.env(?!\.example)/.test(path)
  );
  // Самого значення не друкуємо: журнали теж хтось читає
  found.forEach(text => fail(`Секрет у файлі: ${text}`));
  envs.forEach(({ path }) => fail(`Файл з налаштуваннями у git: ${path}`));
  if (!found.length && !envs.length) done('секретів у файлах немає');
};

const checkHistory = async () => {
  const found = findSecrets(await git('log', '--all', '-p', '--no-color'));
  found.forEach(({ name }) => fail(`Секрет у старих комітах: ${name}`));
  if (!found.length) done('секретів у старих комітах немає');
};

// --- Небезпечний код ---

const RULES = [
  {
    files: /^(?:src|app\/src|server\/src)\/.*\.js$/,
    pattern:
      /\.(?:inner|outer)HTML\s*=|insertAdjacentHTML|document\.write|dangerouslySetInnerHTML/,
    text: 'HTML з рядка: чужий текст може стати скриптом. Бери textContent',
  },
  {
    files: /^(?:src|app\/src|server\/src)\/.*\.js$/,
    pattern: /\beval\s*\(|new Function\s*\(|\$where|child_process/,
    text: 'виконання коду з рядка',
  },
  {
    files: /^app\/src\/.*\.js$/,
    pattern: /react-native-webview|AsyncStorage/,
    text: 'WebView або незахищене сховище в застосунку',
  },
  {
    files: /^src\/.*\.html$/,
    pattern: /<script(?![^>]*\bsrc=)|\son[a-z]+\s*=\s*["']|\sstyle\s*=\s*["']/i,
    text: 'скрипт або стиль просто в HTML: його заблокує CSP',
  },
  {
    files: /^(?:src|app\/src|app\/eas\.json|app\/app\.json)/,
    pattern: /["'(]http:\/\/(?!www\.w3\.org|127\.0\.0\.1|localhost)/,
    text: 'незашифрована адреса http://',
  },
  {
    files: /^server\/src\/(?!config\.js).*\.js$/,
    pattern: /process\.env/,
    text: 'змінні середовища читаємо лише в config.js',
  },
  {
    files: /^vite\.config\.js$/,
    pattern: /sourcemap:(?!\s*false)/,
    text: 'карти коду показали б усім вихідний код сайту',
  },
  {
    files: /^\.github\/workflows\/.*\.ya?ml$/,
    pattern: /uses:\s*(?!\.\/)[^\s@]+@(?![0-9a-f]{40}\b)/,
    text: 'чужий код у збірці треба закріпити за повним номером коміту',
  },
];

const checkCode = files => {
  const before = problems.length;
  for (const { path, text } of files) {
    for (const rule of RULES.filter(item => item.files.test(path))) {
      text.split(/\r?\n/).forEach((line, index) => {
        if (/^\s*(?:\/\/|\*|#)/.test(line) || !rule.pattern.test(line)) return;
        fail(`${path}:${index + 1} — ${rule.text}`);
      });
    }
  }
  const assets = `${ROOT}dist/assets`;
  if (existsSync(assets) && readdirSync(assets).some(f => f.endsWith('.map'))) {
    fail('dist/assets містить карти коду (.map): збери сайт ще раз');
  }
  if (problems.length === before) done('небезпечних місць у коді немає');
};

// --- Залежності ---

const readAudit = async folder => {
  // На Windows npm — це командний файл, тому потрібен shell. Рядок сталий
  const options = { cwd: ROOT + folder, maxBuffer: 2 ** 26, shell: true };
  const { stdout } = await run('npm audit --json', options).catch(
    error => error
  );
  const report = JSON.parse(stdout);
  if (!report.vulnerabilities)
    throw new Error(report.message ?? 'немає відповіді');
  return Object.values(report.vulnerabilities)
    .flatMap(({ via }) => via)
    .filter(item => item.url)
    .map(item => ({ ...item, id: item.url.split('/').pop() }));
};

const checkPackages = async () => {
  const folders = { сайт: '', сервер: 'server', застосунок: 'app' };
  await Promise.all(
    Object.entries(folders).map(async ([name, folder]) => {
      let items;
      try {
        items = await readAudit(folder);
      } catch (error) {
        fail(`${name}: npm audit не спрацював (${error.message})`);
        return;
      }
      const fresh = items.filter(({ id }) => !ACCEPTED_ADVISORIES.has(id));
      fresh.forEach(({ name: pack, severity, id, title }) =>
        fail(`${name}: ${pack} (${severity}) ${title} — ${id}`)
      );
      if (fresh.length) return;
      const known = new Set(items.map(({ id }) => id)).size;
      done(`${name}: нових уразливостей у пакетах немає`);
      if (known)
        note(`${name}: прийнятих ризиків — ${known}, див. accepted-risks.md`);
    })
  );
};

// --- Живий сайт: близько десяти звичайних запитів, без навантаження ---

const checkLive = async () => {
  const get = (path, options) =>
    fetch(LIVE_URL + path, {
      redirect: 'manual',
      signal: AbortSignal.timeout(90000), // безкоштовний сервер може спати
      ...options,
    });
  const check = (isGood, good, bad) => (isGood ? done(good) : fail(bad));

  const home = await get('/');
  const csp = home.headers.get('content-security-policy') ?? '';
  const expected = {
    'content-security-policy': /default-src 'self'.*frame-ancestors 'none'/,
    'strict-transport-security': /max-age=\d{7,}/,
    'x-content-type-options': /nosniff/,
    'x-frame-options': /DENY/i,
    'referrer-policy': /no-referrer/,
    'permissions-policy': /camera=\(\)/,
  };
  const missing = Object.entries(expected)
    .filter(([name, value]) => !value.test(home.headers.get(name) ?? ''))
    .map(([name]) => name);
  check(
    !missing.length && !/unsafe-(?:inline|eval)/.test(csp),
    'захисні заголовки на місці',
    `заголовки відсутні або слабкі: ${missing.join(', ') || 'CSP'}`
  );

  const script = (await home.text()).match(/\/assets\/[\w.-]+\.js/)?.[0];
  const closed = ['/.env', '/.git/config', '/package.json', '/server/.env'];
  if (script) closed.push(`${script}.map`);
  const answers = await Promise.all(closed.map(path => get(path)));
  const open = closed.filter((_, index) => answers[index].status === 200);
  check(!open.length, 'службові файли закриті', `відкрито: ${open.join(', ')}`);

  const [session, signOut, plain] = await Promise.all([
    get('/api/auth/session', { headers: { Origin: 'https://example.com' } }),
    get('/api/auth/signout', {
      method: 'POST',
      headers: { 'Sec-Fetch-Site': 'cross-site' },
    }),
    fetch(LIVE_URL.replace('https', 'http'), { redirect: 'manual' }),
  ]);
  check(
    !session.headers.has('access-control-allow-origin') &&
      session.headers.get('cache-control') === 'no-store',
    'чужий сайт не прочитає даних, вони не кешуються',
    'API відкрите чужим сайтам або кешується'
  );
  check(
    signOut.status === 403,
    'чужий сайт не може діяти за користувача',
    `вихід із чужого сайту: ${signOut.status} замість 403`
  );
  check(
    plain.status >= 300 && plain.status < 400,
    'http:// веде на https://',
    'сайт відкривається без шифрування'
  );
};

const files = await readProject();
console.log('Код і секрети');
checkSecrets(files);
checkCode(files);
if (args.has('--history')) await checkHistory();
console.log('Пакети');
await checkPackages();
if (args.has('--live')) {
  console.log(`Живий сайт ${LIVE_URL}`);
  await checkLive().catch(error => fail(`живий сайт: ${error.message}`));
}

if (problems.length) {
  console.log(`\nЗнайдено: ${problems.length}`);
  problems.forEach(text => console.log(`  ✗ ${text}`));
  process.exitCode = 1;
} else {
  console.log('\nУсе гаразд');
}
