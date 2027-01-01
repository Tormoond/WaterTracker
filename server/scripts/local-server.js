import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { startLocalMongo } from './local-mongo.js';
import { createApp } from '../src/app.js';

// Спільне для всіх наборів тестів: тимчасова база, сервер і запити до нього
export const PASSWORD = 'river-stone-1';
export const NO_LIMITS = { api: 1e6, auth: 1e6, password: 1e6 };

export const startTestServer = async () => {
  const database = await startLocalMongo();
  await mongoose.connect(database.getUri());
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));

  const mails = [];
  const sendMail = async mail => mails.push(mail);
  const servers = [];
  const listen = options =>
    new Promise(resolve => {
      const server = createApp(options).listen(0, '127.0.0.1', () =>
        resolve(`http://127.0.0.1:${server.address().port}/api`)
      );
      servers.push(server);
    });
  const base = await listen({ limits: NO_LIMITS, sendMail });

  const call = async (
    method,
    path,
    { body, token, headers, url = base } = {}
  ) => {
    const response = await fetch(url + path, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return {
      status: response.status,
      body: text ? JSON.parse(text) : null,
      cookie: response.headers.get('set-cookie'),
    };
  };

  let counter = 0;
  const register = async () => {
    const email = `user${(counter += 1)}@mail.com`;
    const { status, body } = await call('POST', '/auth/signup', {
      body: { email, password: PASSWORD, client: 'app' },
    });
    assert.equal(status, 201);
    return { email, token: body.token, user: body.user };
  };

  const stop = async () => {
    servers.forEach(server => server.close());
    await mongoose.disconnect();
    await database.stop();
  };

  return { base, call, listen, mails, register, sendMail, stop };
};
