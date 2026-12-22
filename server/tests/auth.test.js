const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');

// Stub pg pool before requiring app so tests run without an external DB
const usersByEmail = new Map();
const pool = require('../db/pool');

pool.query = async (sql, params = []) => {
  if (sql.includes('INSERT INTO users')) {
    const [email, passwordHash, name] = params;
    if (usersByEmail.has(email)) {
      const err = new Error('duplicate key value violates unique constraint');
      err.code = '23505';
      throw err;
    }
    const user = {
      id: crypto.randomUUID(),
      email,
      password_hash: passwordHash,
      name,
      role: 'fan',
    };
    usersByEmail.set(email, user);
    return { rows: [{ id: user.id, email: user.email, name: user.name, role: user.role }] };
  }

  if (sql.includes('FROM users') && sql.includes('WHERE email = $1')) {
    const [email] = params;
    const user = usersByEmail.get(email);
    return { rows: user ? [user] : [] };
  }

  return { rows: [] };
};

const { app } = require('../index');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// Add temporary test-only admin-protected route
app.get('/api/test-admin', requireAuth, requireAdmin, (req, res) => {
  res.json({ ok: true, user: req.user });
});

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('GET /api/health returns { status: "ok" }', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(body, { status: 'ok' });
});

test('POST /api/auth/signup forces role=fan and POST /api/auth/login authenticates', async () => {
  const signupRes = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'Fan1@Example.com',
      password: 'password123',
      name: 'Virat Fan',
      role: 'admin', // Attempt privilege escalation — must be ignored
    }),
  });
  assert.equal(signupRes.status, 201);
  const signupBody = await signupRes.json();
  assert.ok(signupBody.token);
  assert.equal(signupBody.user.email, 'fan1@example.com');
  assert.equal(signupBody.user.name, 'Virat Fan');
  assert.equal(signupBody.user.role, 'fan');

  // Duplicate signup returns 409
  const dupRes = await fetch(`${baseUrl}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'fan1@example.com',
      password: 'password123',
      name: 'Virat Fan',
    }),
  });
  assert.equal(dupRes.status, 409);

  // Login succeeds
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'fan1@example.com',
      password: 'password123',
    }),
  });
  assert.equal(loginRes.status, 200);
  const loginBody = await loginRes.json();
  assert.ok(loginBody.token);
  assert.equal(loginBody.user.role, 'fan');

  // Wrong password returns 401
  const badLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'fan1@example.com',
      password: 'wrongpassword',
    }),
  });
  assert.equal(badLoginRes.status, 401);

  // Fan cannot access admin route (403)
  const adminRes = await fetch(`${baseUrl}/api/test-admin`, {
    headers: { Authorization: `Bearer ${loginBody.token}` },
  });
  assert.equal(adminRes.status, 403);

  // Unauthenticated cannot access admin route (401)
  const unauthRes = await fetch(`${baseUrl}/api/test-admin`);
  assert.equal(unauthRes.status, 401);
});
