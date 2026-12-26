// Перед збіркою APK: адреса сервера записується в застосунок назавжди, тому
// спершу перевіряємо, що за нею відповідає наш сервер
const { build } = require('../eas.json');

const TIMEOUT = 90000; // безкоштовний Render прокидається близько хвилини

const fail = message => {
  console.error(`\n${message}\n`);
  process.exit(1);
};

const check = async () => {
  const url = build.preview.env.EXPO_PUBLIC_API_URL;
  if (!/^https:\/\/[^/]+$/.test(url)) {
    fail(
      'Write the server address to EXPO_PUBLIC_API_URL in app/eas.json, ' +
        'for example https://water-tracker.onrender.com (no / at the end)'
    );
  }

  console.log(`Checking ${url} (up to a minute if the server is asleep)...`);
  try {
    const response = await fetch(`${url}/api/health`, {
      signal: AbortSignal.timeout(TIMEOUT),
    });
    const { database } = await response.json();
    if (!database) fail('The server works, but the database is not connected');
  } catch {
    fail(`${url} does not answer as the Tracker of Water server`);
  }
  console.log('The server is ready');
};

check();
