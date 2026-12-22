const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.warn('[db] DATABASE_URL is not set; using in-memory fallback store.');
}

const isLocal =
  !connectionString ||
  connectionString.includes('localhost') ||
  connectionString.includes('127.0.0.1');

const pool = new Pool({
  connectionString,
  ssl: isLocal ? false : { rejectUnauthorized: false },
  connectionTimeoutMillis: 4000,
});

let dbAvailable = Boolean(connectionString);

function isDbAvailable() {
  return dbAvailable && Boolean(process.env.DATABASE_URL);
}

function setDbAvailable(val) {
  dbAvailable = Boolean(val);
}

async function initDatabase() {
  if (!process.env.DATABASE_URL) {
    dbAvailable = false;
    return false;
  }

  try {
    await pool.query('SELECT 1');
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await pool.query(schemaSql);

    await pool.query(
      `INSERT INTO matches (id, title, team_a, team_b, team_a_short, team_b_short, status, current_innings, total_overs)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO NOTHING`,
      ['demo', 'IND vs AUS · T20 Live', 'India', 'Australia', 'IND', 'AUS', 'live', 1, 20]
    );

    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@krikbuzz.live').trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
    const adminName = process.env.ADMIN_NAME || 'Match Admin';
    const passwordHash = await bcrypt.hash(adminPassword, 10);

    await pool.query(
      `INSERT INTO users (email, password_hash, name, role)
       VALUES ($1, $2, $3, 'admin')
       ON CONFLICT (email) DO NOTHING`,
      [adminEmail, passwordHash, adminName]
    );

    dbAvailable = true;
    console.log('[db] PostgreSQL connected and schema/seed verified.');
    return true;
  } catch (err) {
    dbAvailable = false;
    console.warn(`[db] PostgreSQL unavailable (${err.message}); falling back to in-memory store.`);
    return false;
  }
}

module.exports = pool;
module.exports.isDbAvailable = isDbAvailable;
module.exports.setDbAvailable = setDbAvailable;
module.exports.initDatabase = initDatabase;
