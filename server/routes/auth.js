const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db/pool');
const { signToken } = require('../middleware/auth');

const router = express.Router();

// In-memory fallback users when PostgreSQL is unavailable
const memoryUsers = new Map();

function ensureMemoryAdmin() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@krikbuzz.live').trim().toLowerCase();
  if (!memoryUsers.has(adminEmail)) {
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
    const adminName = process.env.ADMIN_NAME || 'Match Admin';
    memoryUsers.set(adminEmail, {
      id: 'admin-memory-1',
      email: adminEmail,
      name: adminName,
      role: 'admin',
      password_hash: bcrypt.hashSync(adminPassword, 10),
    });
  }
}

function useDb() {
  // Allow auth.test.js to stub pool.query when DATABASE_URL is unset
  if (typeof pool.isDbAvailable === 'function') {
    return pool.isDbAvailable();
  }
  return Boolean(process.env.DATABASE_URL);
}

router.post('/signup', async (req, res) => {
  try {
    const { email, password, name } = req.body || {};

    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({ error: 'Valid email is required' });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();
    const passwordHash = await bcrypt.hash(password, 10);

    if (!useDb()) {
      ensureMemoryAdmin();
      if (memoryUsers.has(normalizedEmail)) {
        return res.status(409).json({ error: 'Email already registered' });
      }
      const user = {
        id: crypto.randomUUID(),
        email: normalizedEmail,
        name: trimmedName,
        role: 'fan',
      };
      memoryUsers.set(normalizedEmail, { ...user, password_hash: passwordHash });
      const token = signToken(user);
      return res.status(201).json({ token, user });
    }

    // Always force role = 'fan' on public signup
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, name, role)
       VALUES ($1, $2, $3, 'fan')
       RETURNING id, email, name, role`,
      [normalizedEmail, passwordHash, trimmedName]
    );

    const user = result.rows[0];
    const token = signToken(user);

    return res.status(201).json({ token, user });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Email already registered' });
    }
    console.error('[auth/signup] Error:', err);
    return res.status(500).json({ error: 'Failed to create account' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    let row = null;

    if (!useDb()) {
      ensureMemoryAdmin();
      row = memoryUsers.get(normalizedEmail) || null;
    } else {
      const result = await pool.query(
        `SELECT id, email, name, role, password_hash
         FROM users
         WHERE email = $1`,
        [normalizedEmail]
      );
      row = result.rows[0] || null;
    }

    if (!row) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = {
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
    };
    const token = signToken(user);

    return res.status(200).json({ token, user });
  } catch (err) {
    console.error('[auth/login] Error:', err);
    return res.status(500).json({ error: 'Failed to log in' });
  }
});

module.exports = router;
