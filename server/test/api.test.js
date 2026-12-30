import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { startLocalMongo } from '../scripts/local-mongo.js';
import { createApp } from '../src/app.js';
import { DayNorma } from '../src/models/day-norma.js';
import { Entry } from '../src/models/entry.js';
import { ResetCode } from '../src/models/reset-code.js';
import { Session } from '../src/models/session.js';
import { User } from '../src/models/user.js';
import { confirmAccount } from '../src/services/account.js';
import { hashPassword } from '../src/services/passwords.js';

let database;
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

let base;
const NO_LIMITS = { api: 1e6, auth: 1e6 };

before(async () => {
  database = await startLocalMongo();
  await mongoose.connect(database.getUri());
  await Promise.all(Object.values(mongoose.models).map(model => model.init()));
  base = await listen({ limits: NO_LIMITS, sendMail });
});

after(async () => {
  servers.forEach(server => server.close());
  await mongoose.disconnect();
  await database.stop();
});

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
const PASSWORD = 'river-stone-1';
const register = async () => {
  const email = `user${(counter += 1)}@mail.com`;
  const { status, body } = await call('POST', '/auth/signup', {
    body: { email, password: PASSWORD, client: 'app' },
  });
  assert.equal(status, 201);
  return { email, token: body.token, user: body.user };
};
const today = new Date().toISOString().slice(0, 10);

test('web sign up sets an httpOnly cookie and hides the token', async () => {
  const { status, body, cookie } = await call('POST', '/auth/signup', {
    body: { email: ' Web@Mail.com ', password: PASSWORD },
  });
  assert.equal(status, 201);
  assert.equal(body.user.email, 'web@mail.com');
  assert.equal(body.user.name, 'web');
  assert.equal(body.token, undefined);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);

  const session = await call('GET', '/auth/session', {
    headers: { Cookie: cookie.split(';')[0] },
  });
  assert.equal(session.body.user.email, 'web@mail.com');
});

test('passwords and tokens are stored only as hashes', async () => {
  const { email, token } = await register();
  const user = await User.findOne({ email }).lean();
  assert.ok(!JSON.stringify(user).includes(PASSWORD));
  const sessions = await Session.find({ user: user._id }).lean();
  assert.ok(!JSON.stringify(sessions).includes(token));
  const { body } = await call('GET', '/auth/session', { token });
  assert.equal(body.user.password, undefined);
});

test('guest has no session and no access to data', async () => {
  const session = await call('GET', '/auth/session');
  assert.deepEqual([session.status, session.body], [200, { user: null }]);
  const requests = [
    ['GET', `/water/day?date=${today}`],
    ['GET', '/water/month?month=2026-01'],
    ['POST', '/water'],
    ['PATCH', '/user'],
    ['PATCH', '/user/norma'],
  ];
  for (const [method, path] of requests) {
    assert.equal((await call(method, path)).status, 401, `${method} ${path}`);
  }
  const forged = await call('GET', '/auth/session', { token: 'forged' });
  assert.equal(forged.body.user, null);
});

test('sign up rejects bad data and a taken email', async () => {
  const { email } = await register();
  const cases = [
    [{ email: 'bad', password: PASSWORD }, 400, 'email'],
    [{ email: 'a@b.com', password: '1234567' }, 400, 'password'],
    [{ email: 'a@b.com', password: 'x'.repeat(65) }, 400, 'password'],
    [{ email: email.toUpperCase(), password: PASSWORD }, 409, 'email'],
    [undefined, 400, 'email'],
  ];
  for (const [body, status, field] of cases) {
    const result = await call('POST', '/auth/signup', { body });
    assert.deepEqual([result.status, result.body.field], [status, field]);
  }
});

test('simultaneous sign ups create one account', async () => {
  const body = { email: 'race@mail.com', password: PASSWORD };
  const results = await Promise.all(
    [1, 2, 3].map(() => call('POST', '/auth/signup', { body }))
  );
  assert.deepEqual(results.map(r => r.status).sort(), [201, 409, 409]);
});

test('sign in: same answer for a wrong password and an unknown email', async () => {
  const { email } = await register();
  const wrong = await call('POST', '/auth/signin', {
    body: { email, password: 'wrong-password' },
  });
  const unknown = await call('POST', '/auth/signin', {
    body: { email: 'nobody@mail.com', password: 'wrong-password' },
  });
  assert.equal(wrong.status, 401);
  assert.deepEqual(wrong.body, unknown.body);
});

test('database operators cannot be injected', async () => {
  const { token } = await register();
  const signIn = await call('POST', '/auth/signin', {
    body: { email: { $ne: null }, password: { $ne: null } },
  });
  assert.equal(signIn.status, 400);
  const day = await call('GET', '/water/day?date[$ne]=1', { token });
  assert.equal(day.status, 400);
});

test('sign out ends the session', async () => {
  const { token } = await register();
  assert.equal((await call('POST', '/auth/signout', { token })).status, 204);
  const { body } = await call('GET', '/auth/session', { token });
  assert.equal(body.user, null);
});

test('expired session does not work', async () => {
  const { token, user } = await register();
  await Session.updateOne({ user: user.id }, { expiresAt: new Date(0) });
  assert.equal((await call('GET', '/auth/session', { token })).body.user, null);
});

test('water: create, sort, update, delete', async () => {
  const { token } = await register();
  const add = (amount, time) =>
    call('POST', '/water', { token, body: { amount, time, date: today } });
  const late = await add(500, '14:00');
  await add(250, '07:00');
  assert.equal(late.status, 201);

  const getDay = async () =>
    (await call('GET', `/water/day?date=${today}`, { token })).body;
  let day = await getDay();
  assert.deepEqual(
    day.entries.map(entry => entry.amount),
    [250, 500]
  );
  assert.deepEqual([day.total, day.percent, day.servings], [750, 50, 2]);

  const path = `/water/${late.body.entry.id}`;
  await call('PATCH', path, { token, body: { amount: 2000, time: '06:00' } });
  day = await getDay();
  assert.equal(day.entries[0].amount, 2000);
  assert.equal(day.percent, 100);

  assert.equal((await call('DELETE', path, { token })).status, 204);
  assert.equal((await call('DELETE', path, { token })).status, 404);
  assert.equal((await getDay()).servings, 1);
});

test('water rejects bad values', async () => {
  const { token } = await register();
  const good = { amount: 100, time: '10:00', date: today };
  const cases = [
    { amount: 0 },
    { amount: 5001 },
    { amount: 1.5 },
    { amount: '100' },
    { time: '24:00' },
    { time: '9:00' },
    { date: '2026-02-30' },
    { date: '2999-01-01' },
  ];
  for (const change of cases) {
    const { status, body } = await call('POST', '/water', {
      token,
      body: { ...good, ...change },
    });
    const label = JSON.stringify(change);
    assert.deepEqual(
      [status, body.field],
      [400, Object.keys(change)[0]],
      label
    );
  }
});

test('users cannot see or change entries of others', async () => {
  const owner = await register();
  const stranger = await register();
  const { body } = await call('POST', '/water', {
    token: owner.token,
    body: { amount: 300, time: '10:00', date: today },
  });
  const path = `/water/${body.entry.id}`;
  const { token } = stranger;
  const change = { amount: 1, time: '10:00' };
  assert.equal(
    (await call('PATCH', path, { token, body: change })).status,
    404
  );
  assert.equal((await call('DELETE', path, { token })).status, 404);
  assert.equal((await call('DELETE', '/water/bad-id', { token })).status, 404);
  const mine = await call('GET', `/water/day?date=${today}`, { token });
  assert.equal(mine.body.servings, 0);
  const own = await call('GET', `/water/day?date=${today}`, owner);
  assert.equal(own.body.total, 300);
});

test('new norma changes today but not past days', async () => {
  const { token } = await register();
  const body = { amount: 750, time: '10:00' };
  await call('POST', '/water', {
    token,
    body: { ...body, date: '2026-01-05' },
  });
  const { body: updated } = await call('PATCH', '/user/norma', {
    token,
    body: { norma: 3000, date: '2026-01-06' },
  });
  assert.equal(updated.user.norma, 3000);
  await call('POST', '/water', {
    token,
    body: { ...body, date: '2026-01-06' },
  });

  const { days } = (await call('GET', '/water/month?month=2026-01', { token }))
    .body;
  assert.equal(days.length, 31);
  assert.deepEqual([days[4].norma, days[4].percent], [1500, 50]);
  assert.deepEqual([days[5].norma, days[5].percent], [3000, 25]);
  assert.deepEqual([days[6].servings, days[6].percent], [0, 0]);

  // Новий запис у минулому дні не міняє тодішню норму
  await call('POST', '/water', {
    token,
    body: { ...body, date: '2026-01-05' },
  });
  const past = await call('GET', '/water/day?date=2026-01-05', { token });
  assert.deepEqual([past.body.norma, past.body.percent], [1500, 100]);

  const february = await call('GET', '/water/month?month=2024-02', { token });
  assert.equal(february.body.days.length, 29);
});

test('profile update, avatar rules and taken email', async () => {
  const { token } = await register();
  const other = await register();
  const avatar = 'data:image/jpeg;base64,/9j/4AAQ';
  const { body } = await call('PATCH', '/user', {
    token,
    body: { name: ' Олена ', gender: 'man', avatar, norma: 1, role: 'admin' },
  });
  assert.equal(body.user.name, 'Олена');
  assert.equal(body.user.avatar, avatar);
  assert.equal(body.user.norma, 1500);

  const bad = [
    'https://evil.example/a.png',
    'data:image/svg+xml;base64,AAAA',
    'data:image/png;base64,AAAA") url("//x',
  ];
  for (const value of bad) {
    const result = await call('PATCH', '/user', {
      token,
      body: { avatar: value },
    });
    assert.deepEqual([result.status, result.body.field], [400, 'avatar']);
  }
  const taken = await call('PATCH', '/user', {
    token,
    body: { email: other.email, oldPassword: PASSWORD },
  });
  assert.deepEqual([taken.status, taken.body.field], [409, 'email']);
});

test('new password signs out other devices only', async () => {
  const { token, email } = await register();
  const second = await call('POST', '/auth/signin', {
    body: { email, password: PASSWORD, client: 'app' },
  });
  const change = oldPassword =>
    call('PATCH', '/user', {
      token,
      body: { oldPassword, newPassword: 'newpassword2' },
    });
  const wrong = await change('nope');
  assert.deepEqual([wrong.status, wrong.body.field], [400, 'oldPassword']);
  assert.equal((await change(undefined)).status, 400);
  assert.equal((await change(PASSWORD)).status, 200);

  const isActive = async value =>
    Boolean((await call('GET', '/auth/session', { token: value })).body.user);
  assert.equal(await isActive(token), true);
  assert.equal(await isActive(second.body.token), false);

  const signIn = password =>
    call('POST', '/auth/signin', { body: { email, password } });
  assert.equal((await signIn(PASSWORD)).status, 401);
  assert.equal((await signIn('newpassword2')).status, 200);
});

const forgot = email => call('POST', '/auth/forgot', { body: { email } });
const reset = (email, code, password = 'newpassword2', client = 'app') =>
  call('POST', '/auth/reset', { body: { email, code, password, client } });

// Лист іде вже після відповіді сервера, тому чекаємо на нього
const waitForCode = async (email, count = 1) => {
  for (let i = 0; i < 100; i += 1) {
    const sent = mails.filter(mail => mail.to === email);
    if (sent.length >= count) return sent[count - 1].text.match(/\d{6}/)[0];
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error(`No mail for ${email}`);
};
const otherCode = code => (code === '111111' ? '222222' : '111111');
const moveBack = (user, minutes) =>
  ResetCode.updateOne(
    { user: user.id },
    { sentAt: new Date(Date.now() - minutes * 60000) }
  );

test('password reset: new password works, old one and old sessions do not', async () => {
  const { email, token } = await register();
  assert.equal((await forgot(email.toUpperCase())).status, 204);
  const code = await waitForCode(email);
  const saved = await ResetCode.find().lean();
  assert.ok(!JSON.stringify(saved).includes(code));

  const short = await reset(email, code, '123');
  assert.deepEqual([short.status, short.body.field], [400, 'password']);
  const wrong = await reset(email, otherCode(code));
  assert.deepEqual([wrong.status, wrong.body.field], [400, 'code']);

  const { status, body } = await reset(email, code);
  assert.equal(status, 200);
  const isActive = async value =>
    Boolean((await call('GET', '/auth/session', { token: value })).body.user);
  assert.equal(await isActive(body.token), true);
  assert.equal(await isActive(token), false);

  const signIn = password =>
    call('POST', '/auth/signin', { body: { email, password } });
  assert.equal((await signIn(PASSWORD)).status, 401);
  assert.equal((await signIn('newpassword2')).status, 200);
  assert.equal((await reset(email, code)).status, 400); // код одноразовий
});

test('password reset on the web uses a cookie', async () => {
  const { email } = await register();
  await forgot(email);
  const answer = await reset(email, await waitForCode(email), undefined, 'web');
  assert.equal(answer.body.token, undefined);
  assert.match(answer.cookie, /HttpOnly/);
});

test('password reset does not reveal unknown emails', async () => {
  const before = mails.length;
  const answer = await forgot('nobody@mail.com');
  assert.deepEqual([answer.status, answer.body], [204, null]);
  const { email } = await register();
  const unknown = await reset('nobody@mail.com', '123456');
  assert.deepEqual(unknown.body, (await reset(email, '123456')).body);
  assert.equal(mails.length, before);
  assert.equal((await forgot('bad')).body.field, 'email');
  assert.equal((await forgot({ $ne: null })).status, 400);
});

test('reset code stops working after five attempts', async () => {
  const { email } = await register();
  await forgot(email);
  const code = await waitForCode(email);
  await Promise.all(
    Array.from({ length: 5 }, () => reset(email, otherCode(code)))
  );
  assert.equal((await reset(email, code)).status, 400);
});

test('reset code used twice at once works only once', async () => {
  const { email } = await register();
  await forgot(email);
  const code = await waitForCode(email);
  const answers = await Promise.all([reset(email, code), reset(email, code)]);
  assert.deepEqual(answers.map(answer => answer.status).sort(), [200, 400]);
});

test('reset code expires and a new one replaces it', async () => {
  const { email, user } = await register();
  await forgot(email);
  const first = await waitForCode(email);
  await moveBack(user, 16);
  assert.equal((await reset(email, first)).status, 400);

  await forgot(email);
  const second = await waitForCode(email, 2);
  if (second !== first) {
    assert.equal((await reset(email, first)).status, 400);
  }
  assert.equal((await reset(email, second)).status, 200);
});

test('reset emails are limited: one a minute, five in a row', async () => {
  const { email, user } = await register();
  const count = () => mails.filter(mail => mail.to === email).length;
  const pause = () => new Promise(resolve => setTimeout(resolve, 500));
  await forgot(email);
  await waitForCode(email);
  await forgot(email);
  await pause();
  assert.equal(count(), 1);
  for (let i = 2; i <= 5; i += 1) {
    await moveBack(user, 2);
    await forgot(email);
    await waitForCode(email, i);
  }
  await moveBack(user, 2);
  await forgot(email);
  await pause();
  assert.equal(count(), 5);
});

test('changing the email cancels the reset code', async () => {
  const { email, token, user } = await register();
  await forgot(email);
  const code = await waitForCode(email);
  const changed = `new-${email}`;
  await call('PATCH', '/user', {
    token,
    body: { email: changed, oldPassword: PASSWORD },
  });
  assert.equal(await ResetCode.countDocuments({ user: user.id }), 0);
  assert.equal((await reset(changed, code)).status, 400);
});

test('failed email can be requested again at once', async () => {
  const { email, user } = await register();
  let isTried = false;
  const url = await listen({
    limits: NO_LIMITS,
    sendMail: async () => {
      isTried = true;
      throw new Error('test: mail server is down');
    },
  });
  const answer = await call('POST', '/auth/forgot', { url, body: { email } });
  assert.equal(answer.status, 204);
  for (let i = 0; i < 100; i += 1) {
    if (isTried && !(await ResetCode.exists({ user: user.id }))) break;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  await forgot(email);
  await waitForCode(email);

  const off = await listen({ isMailReady: false });
  const { status } = await call('POST', '/auth/forgot', {
    url: off,
    body: { email },
  });
  assert.equal(status, 503);
});

test('account is deleted with all its data and only by password', async () => {
  const { email, token, user } = await register();
  const other = await register();
  for (const owner of [token, other.token]) {
    await call('POST', '/water', {
      token: owner,
      body: { amount: 250, time: '10:00', date: today },
    });
  }
  await forgot(email);
  await waitForCode(email);
  const second = await call('POST', '/auth/signin', {
    body: { email, password: PASSWORD, client: 'app' },
  });
  const remove = body => call('POST', '/user/delete', { token, body });
  const count = async id =>
    Promise.all([
      User.countDocuments({ _id: id }),
      ...[Entry, DayNorma, Session, ResetCode].map(model =>
        model.countDocuments({ user: id })
      ),
    ]);

  for (const body of [{}, { password: '' }, { password: 'wrong' }]) {
    const answer = await remove(body);
    assert.deepEqual([answer.status, answer.body.field], [400, 'password']);
  }
  assert.deepEqual(await count(user.id), [1, 1, 1, 2, 1]);

  assert.equal((await remove({ password: PASSWORD })).status, 204);
  assert.deepEqual(await count(user.id), [0, 0, 0, 0, 0]);
  assert.deepEqual(await count(other.user.id), [1, 1, 1, 1, 0]);

  for (const old of [token, second.body.token]) {
    const day = await call('GET', `/water/day?date=${today}`, { token: old });
    assert.equal(day.status, 401);
  }
  const signIn = await call('POST', '/auth/signin', {
    body: { email, password: PASSWORD },
  });
  assert.equal(signIn.status, 401);
  const again = await call('POST', '/auth/signup', {
    body: { email, password: PASSWORD },
  });
  assert.equal(again.status, 201); // пошта знову вільна
});

test('guest cannot delete an account', async () => {
  const { status } = await call('POST', '/user/delete', {
    body: { password: PASSWORD },
  });
  assert.equal(status, 401);
});

test('sign in attempts are limited', async () => {
  const url = await listen({ limits: { auth: 3 } });
  const statuses = [];
  for (let i = 0; i < 4; i += 1) {
    const { status } = await call('POST', '/auth/signin', {
      url,
      body: { email: 'nobody@mail.com', password: 'x' },
    });
    statuses.push(status);
  }
  assert.deepEqual(statuses, [401, 401, 401, 429]);
});

test('one account cannot be guessed from many addresses', async () => {
  const { email } = await register();
  const url = await listen({ limits: { ...NO_LIMITS, account: 3 } });
  const signIn = async (address, password) =>
    (
      await call('POST', '/auth/signin', {
        url,
        body: { email: address, password },
      })
    ).status;
  const guesses = await Promise.all(
    [1, 2, 3, 4, 5].map(number => signIn(email, `guess-${number}`))
  );
  assert.deepEqual(guesses.sort(), [401, 401, 401, 429, 429]);
  assert.equal(await signIn(email.toUpperCase(), 'guess'), 429);
  assert.equal(await signIn('nobody@mail.com', 'guess'), 401);
});

test('successful sign ins do not use up the account limit', async () => {
  const { email } = await register();
  const url = await listen({ limits: { ...NO_LIMITS, account: 2 } });
  for (let i = 0; i < 3; i += 1) {
    const { status } = await call('POST', '/auth/signin', {
      url,
      body: { email, password: PASSWORD },
    });
    assert.equal(status, 200);
  }
});

test('new email needs the current password', async () => {
  const { email, token } = await register();
  const change = body => call('PATCH', '/user', { token, body });
  const next = `next-${email}`;

  for (const oldPassword of [undefined, 'wrong-password']) {
    const { status, body } = await change({ email: next, oldPassword });
    assert.deepEqual([status, body.field], [400, 'oldPassword']);
  }
  // та сама пошта разом з рештою профілю пароля не потребує
  const same = await change({ email: email.toUpperCase(), name: 'Same' });
  assert.deepEqual([same.status, same.body.user.email], [200, email]);

  const { status, body } = await change({ email: next, oldPassword: PASSWORD });
  assert.deepEqual([status, body.user.email], [200, next]);
});

test('current password cannot be guessed by a stolen session', async () => {
  const { token } = await register();
  const url = await listen({ limits: { ...NO_LIMITS, password: 3 } });
  const send = (method, path, body) => call(method, path, { url, token, body });
  const guess = 'guess-guess';
  const answers = [
    await send('POST', '/user/delete', { password: guess }),
    await send('PATCH', '/user', {
      oldPassword: guess,
      newPassword: 'new-stone-1',
    }),
    await send('PATCH', '/user', { oldPassword: guess, email: 'x@mail.com' }),
    await send('POST', '/user/delete', { password: PASSWORD }),
  ];
  assert.deepEqual(
    answers.map(({ status }) => status),
    [400, 400, 400, 429]
  );
});

test('ordinary profile mistakes do not count as password guesses', async () => {
  const { token } = await register();
  const url = await listen({ limits: { ...NO_LIMITS, password: 2 } });
  const send = body => call('PATCH', '/user', { url, token, body });
  for (let i = 0; i < 3; i += 1) {
    assert.equal((await send({ avatar: 'bad' })).status, 400);
  }
  assert.equal((await send({ name: 'Olena' })).status, 200);
});

test('easy passwords are rejected everywhere', async () => {
  const { email, token } = await register();
  const easy = [
    'password',
    'Password2026!',
    '12345678',
    'aaaaaaaa',
    'qwerty123',
  ];
  for (const password of easy) {
    const { status, body } = await call('POST', '/auth/signup', {
      body: { email: 'easy@mail.com', password },
    });
    assert.deepEqual([status, body.field], [400, 'password'], password);
  }
  const own = await call('POST', '/auth/signup', {
    body: { email: 'easy.name@mail.com', password: 'easy.name' },
  });
  assert.equal(own.status, 400);
  const change = await call('PATCH', '/user', {
    token,
    body: { oldPassword: PASSWORD, newPassword: 'qwerty123' },
  });
  assert.deepEqual([change.status, change.body.field], [400, 'newPassword']);
  assert.equal(
    (await reset(email, '000000', 'password1')).body.field,
    'password'
  );
});

test('password reset takes as long for an unknown email', async () => {
  const measure = async action => {
    const start = performance.now();
    await action();
    return performance.now() - start;
  };
  const hash = await measure(() => hashPassword(PASSWORD));
  const answer = await measure(() => reset('nobody@mail.com', '000000'));
  assert.ok(answer > hash / 3, `${answer} ms, one hash takes ${hash} ms`);
});

test('one day and one hour have a limit of records', async () => {
  const { token, user } = await register();
  const entry = { amount: 1, time: '10:00', date: '2026-01-05' };
  await Entry.insertMany(
    Array.from({ length: 99 }, () => ({ ...entry, user: user.id }))
  );
  const add = (url, date = entry.date) =>
    call('POST', '/water', { url, token, body: { ...entry, date } });
  assert.equal((await add(base)).status, 201);
  assert.equal((await add(base)).status, 400);

  const url = await listen({ limits: { ...NO_LIMITS, write: 2 } });
  const statuses = [];
  for (let i = 0; i < 3; i += 1) {
    statuses.push((await add(url, '2026-01-06')).status);
  }
  assert.deepEqual(statuses, [201, 201, 429]);
});

test('too many requests are stopped, the health check is not', async () => {
  const url = await listen({ limits: { api: 2 } });
  const statuses = [];
  for (let i = 0; i < 3; i += 1) {
    statuses.push((await call('GET', '/auth/session', { url })).status);
  }
  assert.deepEqual(statuses, [200, 200, 429]);
  assert.equal((await call('GET', '/health', { url })).status, 200);
});

test('nothing is left after the account is deleted', async () => {
  const { user } = await register();
  await confirmAccount(user.id); // акаунт є — нічого не робить
  await User.deleteOne({ _id: user.id });
  // запит був у дорозі й записав воду вже після видалення
  await Entry.create({ user: user.id, date: today, time: '10:00', amount: 1 });
  await assert.rejects(confirmAccount(user.id), { status: 401 });
  assert.equal(await Entry.countDocuments({ user: user.id }), 0);
});

test('answers have protective headers', async () => {
  const { headers } = await fetch(`${base}/health`);
  const policy = headers.get('content-security-policy');
  assert.match(policy, /style-src 'self'(;|$)/);
  assert.match(policy, /frame-ancestors 'none'/);
  assert.doesNotMatch(policy, /unsafe/);
  assert.match(headers.get('permissions-policy'), /camera=\(\)/);
});

test('broken requests get a clean answer', async () => {
  const response = await fetch(`${base}/auth/signin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad',
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    message: 'Invalid request',
    field: null,
  });
  const large = await call('POST', '/auth/signin', {
    body: { email: 'x'.repeat(300000) },
  });
  assert.equal(large.status, 413);
  assert.equal((await call('GET', '/unknown')).status, 404);
});
