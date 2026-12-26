const http = require('node:http');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// У розробці телефон бачить лише цей сервер (Expo), тому запити /api
// передаємо звідси бекенду. Сам бекенд лишається закритим для мережі
const proxyApi = (req, res) => {
  const request = http.request(
    {
      host: '127.0.0.1',
      port: process.env.API_PORT || 3000,
      path: req.url,
      method: req.method,
      headers: req.headers,
    },
    response => {
      res.writeHead(response.statusCode, response.headers);
      response.pipe(res);
    }
  );
  request.on('error', () => {
    if (!res.headersSent) res.writeHead(502);
    res.end();
  });
  req.pipe(request);
};

config.server.enhanceMiddleware = middleware => (req, res, next) =>
  req.url.startsWith('/api/') ? proxyApi(req, res) : middleware(req, res, next);

// Код анімацій збирає плагін із react-native-worklets, і його версія має
// збігатися з бібліотекою. Кеш, зібраний іншою версією, не беремо
const { version } = require('react-native-worklets/package.json');
config.cacheVersion = `${config.cacheVersion}:worklets-${version}`;

module.exports = config;
