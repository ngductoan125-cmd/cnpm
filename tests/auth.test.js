const express = require('express');
const session = require('express-session');
const request = require('supertest');
const { getDb, closeDb } = require('../src/config/db');
const authRoutes = require('../src/routes/authRoutes');
const { requireAuth, requireAdmin } = require('../src/middleware/authMiddleware');

function createTestApp() {
  const app = express();
  app.use(express.json());
  app.use(
    session({
      secret: 'test-secret',
      resave: false,
      saveUninitialized: false,
    })
  );
  app.use('/api/auth', authRoutes);
  app.get('/api/protected', requireAuth, (req, res) => {
    res.json({ ok: true, user: req.session.user });
  });
  app.get('/api/admin-only', requireAuth, requireAdmin, (req, res) => {
    res.json({ ok: true });
  });
  return app;
}

describe('Auth API (US01)', () => {
  let app;

  beforeAll(async () => {
    await closeDb();
    await getDb(':memory:');
    app = createTestApp();
  });

  afterAll(async () => {
    await closeDb();
  });

  test('POST /api/auth/register creates a customer, hashes password, and never returns password_hash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'alice@example.com',
      username: 'alice',
      password: 'Password123!',
      fullname: 'Alice Nguyen',
      phone: '0901112222',
      address: '123 Le Loi, HN',
      role: 'admin', // should be ignored
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe('alice@example.com');
    expect(res.body.user.username).toBe('alice');
    expect(res.body.user.fullname).toBe('Alice Nguyen');
    expect(res.body.user.role).toBe('customer');
    expect(res.body.user.password_hash).toBeUndefined();
    expect(res.body.user.passwordHash).toBeUndefined();

    const db = await getDb();
    const row = await db.get('SELECT * FROM users WHERE email = ?', ['alice@example.com']);
    expect(row).toBeDefined();
    expect(row.password_hash).toMatch(/^\$2[aby]\$/);
    expect(row.password_hash).not.toBe('Password123!');
  });

  test('POST /api/auth/register rejects duplicate email or username with 409', async () => {
    const dupEmail = await request(app).post('/api/auth/register').send({
      email: 'alice@example.com',
      username: 'alice2',
      password: 'Password123!',
      fullname: 'Alice Two',
    });
    expect(dupEmail.statusCode).toBe(409);

    const dupUsername = await request(app).post('/api/auth/register').send({
      email: 'alice2@example.com',
      username: 'alice',
      password: 'Password123!',
      fullname: 'Alice Two',
    });
    expect(dupUsername.statusCode).toBe(409);
  });

  test('POST /api/auth/register validates required fields, email format, and password length', async () => {
    const missing = await request(app).post('/api/auth/register').send({
      email: 'bob@example.com',
    });
    expect(missing.statusCode).toBe(400);

    const badEmail = await request(app).post('/api/auth/register').send({
      email: 'not-an-email',
      username: 'bob',
      password: 'Password123!',
      fullname: 'Bob',
    });
    expect(badEmail.statusCode).toBe(400);

    const shortPw = await request(app).post('/api/auth/register').send({
      email: 'bob@example.com',
      username: 'bob',
      password: '123',
      fullname: 'Bob',
    });
    expect(shortPw.statusCode).toBe(400);
  });

  test('GET /api/auth/me returns 401 when unauthenticated', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toBe(401);
  });

  test('Login -> Me -> Protected -> Logout lifecycle works with session cookie', async () => {
    const agent = request.agent(app);

    // Wrong password
    const badLogin = await agent.post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword',
    });
    expect(badLogin.statusCode).toBe(401);

    // Valid login by email
    const loginRes = await agent.post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123!',
    });
    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body.user).toEqual({
      id: expect.any(Number),
      username: 'alice',
      email: 'alice@example.com',
      fullname: 'Alice Nguyen',
      role: 'customer',
    });

    // /me returns current session user
    const meRes = await agent.get('/api/auth/me');
    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.user.username).toBe('alice');

    // Protected route allows customer, admin route rejects customer with 403
    const protectedRes = await agent.get('/api/protected');
    expect(protectedRes.statusCode).toBe(200);

    const adminRes = await agent.get('/api/admin-only');
    expect(adminRes.statusCode).toBe(403);

    // Logout destroys session
    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.statusCode).toBe(200);

    const meAfterLogout = await agent.get('/api/auth/me');
    expect(meAfterLogout.statusCode).toBe(401);
  });

  test('POST /api/auth/login also works using username', async () => {
    const res = await request(app).post('/api/auth/login').send({
      username: 'alice',
      password: 'Password123!',
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.user.email).toBe('alice@example.com');
  });
});
