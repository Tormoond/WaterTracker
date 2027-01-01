import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createTransport } from 'nodemailer';
import { Session } from '../src/models/session.js';
import { User } from '../src/models/user.js';
import { hashPassword } from '../src/services/passwords.js';
import { deleteAllSessions } from '../src/services/sessions.js';
import {
  NO_LIMITS,
  PASSWORD,
  startTestServer,
} from '../scripts/local-server.js';

// Кожен тест — одна атака з аудиту. Спершу він падав на старому коді й цим
// доводив слабке місце, тепер стежить, щоб воно не повернулося

let server;
let call;
let register;
before(async () => {
  server = await startTestServer();
  ({ call, register } = server);
});
after(() => server.stop());

const NEW_PASSWORD = 'mountain-lake-2';

const isActive = async token =>
  Boolean((await call('GET', '/auth/session', { token })).body.user);
const signIn = (email, password = PASSWORD, options = {}) =>
  call('POST', '/auth/signin', {
    body: { email, password, client: 'app' },
    ...options,
  });
// Те саме, що робить скидання пароля за кодом із листа
const resetByOwner = async (userId, password = NEW_PASSWORD) => {
  await User.updateOne(
    { _id: userId },
    { password: await hashPassword(password) }
  );
  await deleteAllSessions(userId);
};

test('stolen token dies when the password is changed', async () => {
  const { token, email } = await register();
  const stolen = token; // та сама копія токена в нападника
  const { status } = await call('PATCH', '/user', {
    token,
    body: { oldPassword: PASSWORD, newPassword: NEW_PASSWORD },
  });
  assert.equal(status, 200);
  assert.equal(await isActive(stolen), false);
  assert.equal((await signIn(email, NEW_PASSWORD)).status, 200);
});

test('site keeps working after a password change: it gets a new cookie', async () => {
  const { email } = await register();
  const cookie = await signInWeb(email);
  const {
    status,
    body,
    cookie: answer,
  } = await call('PATCH', '/user', {
    headers: { Cookie: cookie },
    body: { oldPassword: PASSWORD, newPassword: NEW_PASSWORD },
  });
  assert.equal(status, 200);
  assert.equal(body.token, undefined); // JavaScript сторінки токена не бачить
  assert.match(answer, /HttpOnly/);
  assert.equal(await isCookieActive(cookie), false);
  assert.equal(await isCookieActive(answer.split(';')[0]), true);
});

test('sign in with the old password does not outlive a reset', async t => {
  const { email, user } = await register();
  // Скидання встигає саме між перевіркою пароля й створенням сесії
  const create = Session.create.bind(Session);
  t.mock.method(Session, 'create', async data => {
    await resetByOwner(user.id);
    return create(data);
  });
  const { status, body } = await signIn(email);
  assert.equal(status, 401);
  assert.equal(body.token, undefined);
  assert.equal(await Session.countDocuments({ user: user.id }), 0);
});

// Сесію прочитали, а далі акаунт змінюється: так виглядає запит у дорозі
const afterSessionIsRead = (t, action) => {
  const findOne = Session.findOne.bind(Session);
  t.mock.method(
    Session,
    'findOne',
    filter => ({
      populate: async path => {
        const session = await findOne(filter).populate(path);
        await action();
        return session;
      },
    }),
    { times: 1 }
  );
};

test('late password change cannot undo a reset by the owner', async t => {
  const { email, token, user } = await register();
  afterSessionIsRead(t, () => resetByOwner(user.id));
  const attack = await call('PATCH', '/user', {
    token,
    body: { oldPassword: PASSWORD, newPassword: 'attacker-pass-9' },
  });
  assert.equal((await signIn(email, 'attacker-pass-9')).status, 401);
  assert.equal((await signIn(email, NEW_PASSWORD)).status, 200);
  assert.equal(attack.status, 401);
});

test('late email change cannot take the account after a reset', async t => {
  const { email, token, user } = await register();
  afterSessionIsRead(t, () => resetByOwner(user.id));
  const attack = await call('PATCH', '/user', {
    token,
    body: { oldPassword: PASSWORD, email: `thief-${email}` },
  });
  assert.equal(attack.status, 401);
  assert.equal((await User.findById(user.id)).email, email);
});

test('one request with a hostile email does not freeze the server', async () => {
  // Старе правило думало над таким рядком близько 40 секунд
  const email = `a@${'.a'.repeat(95000)}@`;
  const start = performance.now();
  const { status } = await call('POST', '/auth/forgot', { body: { email } });
  assert.equal(status, 400);
  assert.ok(performance.now() - start < 2000);
});

test('email address always means exactly one mailbox', async () => {
  const transport = createTransport({ streamTransport: true });
  const addresses = [
    'a<victim@mail.com>b.co',
    'a,victim@mail.com',
    'victim@mail.com,b@mail.com',
    'victim@mail.com;b.co',
    '"a"<victim@mail.com>',
    'a(b)@mail.com',
    'a:victim@mail.com',
    'a\u0000@mail.com',
    'аdmin@mail.com', // перша літера — кирилична
    '.a@mail.com.',
    'a@-mail.com',
  ];
  for (const address of addresses) {
    const { status } = await call('POST', '/auth/signup', {
      body: { email: address, password: PASSWORD, client: 'app' },
    });
    const { envelope } = await transport
      .sendMail({ from: 'x@x.co', to: address, text: '-' })
      .catch(error => ({ envelope: { to: [error.message] } }));
    assert.equal(status, 400, `${address} → ${envelope.to.join(' | ')}`);
  }
  for (const address of ["o'neil+water@mail.co.uk", 'a_b-c.d@sub.mail.com']) {
    const { status } = await call('POST', '/auth/signup', {
      body: { email: address, password: PASSWORD, client: 'app' },
    });
    assert.equal(status, 201, address);
  }
});

const signInWeb = async (email, cookie) =>
  (
    await call('POST', '/auth/signin', {
      body: { email, password: PASSWORD },
      headers: cookie && { Cookie: cookie },
    })
  ).cookie?.split(';')[0];
const isCookieActive = async cookie =>
  Boolean(
    (await call('GET', '/auth/session', { headers: { Cookie: cookie } })).body
      .user
  );

test('another site cannot sign the user out', async () => {
  const { email } = await register();
  const cookie = await signInWeb(email);
  const attack = await call('POST', '/auth/signout', {
    headers: { Cookie: cookie, 'Sec-Fetch-Site': 'cross-site' },
  });
  assert.equal(attack.status, 403);
  assert.equal(attack.cookie, null);
  assert.equal(await isCookieActive(cookie), true);

  const own = await call('POST', '/auth/signout', {
    headers: { Cookie: cookie, 'Sec-Fetch-Site': 'same-origin' },
  });
  assert.equal(own.status, 204);
  assert.equal(await isCookieActive(cookie), false);
});

test('another sign in on the same browser closes the old session', async () => {
  const { email } = await register();
  const first = await signInWeb(email);
  const second = await signInWeb(email, first);
  assert.equal(await isCookieActive(first), false);
  assert.equal(await isCookieActive(second), true);
});

test('password made of the email name is weak', async () => {
  const attempt = (email, password) =>
    call('POST', '/auth/signup', { body: { email, password, client: 'app' } });
  for (const password of ['oleksandr1990', 'Oleksandr2026!', 'oleksandr']) {
    const { status } = await attempt('oleksandr@mail.com', password);
    assert.equal(status, 400, password);
  }
  // Коротке ім'я всередині довгого пароля нічого не псує
  assert.equal((await attempt('an@mail.com', 'an-ocean-breeze')).status, 201);
});

test('password checks are limited even when the password is right', async () => {
  const url = await server.listen({ limits: { ...NO_LIMITS, password: 3 } });
  const { token, email } = await register();
  const statuses = [];
  for (let i = 0; i < 4; i += 1) {
    const { status } = await call('PATCH', '/user', {
      url,
      token,
      body: { oldPassword: PASSWORD, email: `n${i}-${email}` },
    });
    statuses.push(status);
  }
  assert.deepEqual(statuses, [200, 200, 200, 429]);
});

test('guesses from a stolen sign-in do not lock the owner out', async () => {
  const url = await server.listen({ limits: { ...NO_LIMITS, password: 2 } });
  const { token: stolen, email } = await register();
  const own = (await signIn(email)).body.token;
  const change = (token, oldPassword) =>
    call('PATCH', '/user', {
      url,
      token,
      body: { oldPassword, newPassword: NEW_PASSWORD },
    });
  for (let i = 0; i < 2; i += 1) {
    assert.equal((await change(stolen, `guess-${i}`)).status, 400);
  }
  assert.equal((await change(stolen, PASSWORD)).status, 429);
  assert.equal((await change(own, PASSWORD)).status, 200);
  assert.equal(await isActive(stolen), false);
});

const waitForMail = async (to, subject) => {
  for (let i = 0; i < 60; i += 1) {
    const mail = server.mails.find(
      item => item.to === to && subject.test(item.subject)
    );
    if (mail) return mail;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  return null;
};

test('owner hears about a new password and a new email', async () => {
  const { token, email } = await register();
  const changed = `next-${email}`;
  await call('PATCH', '/user', {
    token,
    body: { oldPassword: PASSWORD, email: changed },
  });
  const moved = await waitForMail(email, /email was changed/i);
  assert.ok(moved, 'the old address gets a notice');
  assert.ok(!moved.text.includes(changed), 'the new address is not disclosed');

  await call('PATCH', '/user', {
    token,
    body: { oldPassword: PASSWORD, newPassword: NEW_PASSWORD },
  });
  assert.ok(await waitForMail(changed, /password was changed/i));
});

test('notices cannot be used to flood a mailbox', async () => {
  const { token, email } = await register();
  const other = `other-${email}`;
  for (let i = 0; i < 10; i += 1) {
    const { status } = await call('PATCH', '/user', {
      token,
      body: { oldPassword: PASSWORD, email: i % 2 ? email : other },
    });
    assert.equal(status, 200);
  }
  await new Promise(resolve => setTimeout(resolve, 200));
  assert.equal(server.mails.filter(({ to }) => to === email).length, 3);
});

test('extra fields in a request change nothing', async () => {
  const { token, email, user } = await register();
  const victim = await register();
  const before = await User.findById(user.id).lean();
  const response = await fetch(`${server.base}/user`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    // Рядком, бо в об'єкті JavaScript __proto__ — не звичайне поле
    body: `{"name":"Ann","password":"x","_id":"${victim.user.id}","norma":1,
      "$set":{"email":"x@x.co"},"__proto__":{"isAdmin":true},
      "constructor":{"prototype":{"isAdmin":true}}}`,
  });
  assert.equal(response.status, 200);
  const saved = await User.findById(user.id).lean();
  assert.deepEqual(
    { ...saved, updatedAt: null },
    { ...before, name: 'Ann', updatedAt: null }
  );
  assert.equal(saved.email, email);
  assert.equal({}.isAdmin, undefined);

  const entry = await call('POST', '/water', {
    token,
    body: {
      amount: 250,
      time: '10:00',
      date: new Date().toISOString().slice(0, 10),
      user: victim.user.id,
    },
  });
  assert.equal(entry.status, 201);
  const day = await call('GET', `/water/day?date=${entry.body.entry.date}`, {
    token: victim.token,
  });
  assert.equal(day.body.entries?.length ?? 0, 0);
});
