require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const pool = require('./pool');

async function seed() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  await pool.query(schemaSql);
  console.log('[seed] Schema ensured.');

  await pool.query(
    `INSERT INTO matches (id, title, team_a, team_b, team_a_short, team_b_short, status, current_innings, total_overs)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (id) DO NOTHING`,
    ['demo', 'IND vs AUS · T20 Live', 'India', 'Australia', 'IND', 'AUS', 'live', 1, 20]
  );
  console.log('[seed] Match "demo" ensured.');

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
  console.log(`[seed] Admin account "${adminEmail}" ensured.`);
}

if (require.main === module) {
  seed()
    .then(() => {
      console.log('[seed] Done.');
      return pool.end();
    })
    .catch((err) => {
      console.error('[seed] Failed:', err);
      process.exit(1);
    });
}

module.exports = { seed };
