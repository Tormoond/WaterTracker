// Перед збіркою: адреса сервера записується в застосунок назавжди, тому
// спершу перевіряємо, що за нею відповідає наш сервер. Для магазину
// (--store) — ще й те, чого вимагає Google Play
const { build } = require('../eas.json');

const TIMEOUT = 90000; // безкоштовний Render прокидається близько хвилини
const STORE_PAGES = ['privacy.html', 'delete-account.html'];

const fail = message => {
  console.error(`\n${message}\n`);
  process.exit(1);
};

const load = url => fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });

const checkPage = async url => {
  const response = await load(url).catch(() => null);
  if (!response?.ok) fail(`${url} does not open. Publish the site first`);
  if (/CONTACT_(EMAIL|NAME)/.test(await response.text())) {
    fail(
      `${url} has no contacts. Replace CONTACT_EMAIL in ` +
        'src/partials/contact.html and CONTACT_NAME in ' +
        'src/partials/privacy.html, then publish the site again'
    );
  }
};

const check = async () => {
  const url = build.base.env.EXPO_PUBLIC_API_URL;
  if (!/^https:\/\/[^/]+$/.test(url)) {
    fail(
      'Write the server address to EXPO_PUBLIC_API_URL in app/eas.json, ' +
        'for example https://water-tracker.onrender.com (no / at the end)'
    );
  }

  console.log(`Checking ${url} (up to a minute if the server is asleep)...`);
  try {
    const { database } = await (await load(`${url}/api/health`)).json();
    if (!database) fail('The server works, but the database is not connected');
  } catch {
    fail(`${url} does not answer as the Tracker of Water server`);
  }
  if (process.argv.includes('--store')) {
    for (const page of STORE_PAGES) await checkPage(`${url}/${page}`);
  }
  console.log('The server is ready');
};

check();
