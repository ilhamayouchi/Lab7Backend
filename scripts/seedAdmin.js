// Crée (ou promeut) un compte ADMIN : npm run seed:admin
// Identifiants modifiables via ADMIN_EMAIL, ADMIN_USERNAME et ADMIN_PASSWORD.
import pool from '../src/config/db.js';
import { hashPassword } from '../src/utils/password.js';

const email = process.env.ADMIN_EMAIL || 'admin@test.com';
const username = process.env.ADMIN_USERNAME || 'admin';
const password = process.env.ADMIN_PASSWORD || '123456';

try {
  const hashed = await hashPassword(password);
  const [existing] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length > 0) {
    await pool.execute("UPDATE users SET role = 'ADMIN', password = ? WHERE email = ?", [hashed, email]);
    console.log(`Compte existant promu ADMIN : ${email}`);
  } else {
    await pool.execute("INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, 'ADMIN')", [
      username,
      email,
      hashed
    ]);
    console.log(`Admin créé : ${email} / ${password}`);
  }
} finally {
  await pool.end();
}
