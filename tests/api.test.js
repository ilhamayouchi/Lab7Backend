// Tests d'intégration : nécessitent MySQL démarré, la base créée (sql/schema.sql) et un fichier .env valide.
// Lancer avec : npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import pool from '../src/config/db.js';
import { config } from '../src/config/env.js';

let server;
let base;
const stamp = Date.now();
const user = { username: `user${stamp}`, email: `user${stamp}@test.com`, password: 'secret123' };
const admin = { username: `adm${stamp}`, email: `adm${stamp}@test.com`, password: 'secret123' };
let userToken;
let adminToken;
let productId;

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body)
  });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
};

before(async () => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await pool.execute('DELETE FROM products WHERE name LIKE ?', [`TestProduit-${stamp}%`]);
  await pool.execute('DELETE FROM users WHERE email IN (?, ?)', [user.email, admin.email]);
  await new Promise((r) => server.close(r));
  await pool.end();
});

test('register : 201, puis 409 si doublon, 400 si invalide', async () => {
  assert.equal((await call('POST', '/api/auth/register', { body: user })).status, 201);
  assert.equal((await call('POST', '/api/auth/register', { body: user })).status, 409);
  assert.equal((await call('POST', '/api/auth/register', { body: { username: 'a', email: 'x', password: '1' } })).status, 400);
  assert.equal((await call('POST', '/api/auth/register', { body: '{ json cassé' })).status, 400);
});

test('le mot de passe est haché et le rôle ne peut pas être imposé par le client', async () => {
  await call('POST', '/api/auth/register', { body: { ...admin, role: 'ADMIN' } });
  const [rows] = await pool.execute('SELECT password, role FROM users WHERE email = ?', [admin.email]);
  assert.equal(rows[0].role, 'USER');
  assert.match(rows[0].password, /^\$2[aby]\$10\$/);
  await pool.execute("UPDATE users SET role = 'ADMIN' WHERE email = ?", [admin.email]);
});

test('login : 200 avec token, 401 si mauvais identifiants', async () => {
  const ok = await call('POST', '/api/auth/login', { body: { email: user.email, password: user.password } });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.role, 'USER');
  userToken = ok.json.token;
  const decoded = jwt.decode(userToken);
  assert.equal(decoded.role, 'USER');
  assert.equal(decoded.exp - decoded.iat, 3600);
  assert.equal(decoded.password, undefined);

  assert.equal((await call('POST', '/api/auth/login', { body: { email: user.email, password: 'faux' } })).status, 401);
  assert.equal((await call('POST', '/api/auth/login', { body: { email: 'inconnu@test.com', password: 'secret123' } })).status, 401);

  const adm = await call('POST', '/api/auth/login', { body: { email: admin.email, password: admin.password } });
  assert.equal(adm.json.role, 'ADMIN');
  adminToken = adm.json.token;
});

test('/me : protégé, ne renvoie pas le mot de passe', async () => {
  assert.equal((await call('GET', '/api/auth/me')).status, 401);
  assert.equal((await call('GET', '/api/auth/me', { token: 'n.importe.quoi' })).status, 403);
  const me = await call('GET', '/api/auth/me', { token: userToken });
  assert.equal(me.status, 200);
  assert.equal(me.json.email, user.email);
  assert.equal(me.json.password, undefined);
});

test('token expiré ou signé avec une autre clé : refusé', async () => {
  const expired = jwt.sign({ id: 1, role: 'ADMIN' }, config.jwt.secret, { expiresIn: -10 });
  assert.equal((await call('GET', '/api/products', { token: expired })).status, 403);
  const forged = jwt.sign({ id: 1, role: 'ADMIN' }, 'mauvaise_cle');
  assert.equal((await call('GET', '/api/products', { token: forged })).status, 403);
});

test('produits : USER lit, mais ne peut pas écrire (403)', async () => {
  assert.equal((await call('GET', '/api/products')).status, 401);
  assert.equal((await call('GET', '/api/products', { token: userToken })).status, 200);
  const body = { name: `TestProduit-${stamp}`, price: 10, quantity: 1 };
  assert.equal((await call('POST', '/api/products', { token: userToken, body })).status, 403);
  assert.equal((await call('PUT', '/api/products/1', { token: userToken, body })).status, 403);
  assert.equal((await call('DELETE', '/api/products/1', { token: userToken })).status, 403);
});

test('produits : ADMIN crée, modifie, supprime', async () => {
  const body = { name: `TestProduit-${stamp}`, description: 'desc', price: 19.9, quantity: 5 };
  const created = await call('POST', '/api/products', { token: adminToken, body });
  assert.equal(created.status, 201);
  assert.equal(created.json.price, 19.9);
  productId = created.json.id;

  assert.equal((await call('POST', '/api/products', { token: adminToken, body })).status, 409);
  assert.equal((await call('POST', '/api/products', { token: adminToken, body: { price: -1 } })).status, 400);

  const updated = await call('PUT', `/api/products/${productId}`, { token: adminToken, body: { ...body, price: 25, quantity: 2 } });
  assert.equal(updated.status, 200);
  assert.equal(updated.json.price, 25);

  assert.equal((await call('GET', `/api/products/${productId}`, { token: userToken })).json.quantity, 2);
  assert.equal((await call('GET', '/api/products/abc', { token: userToken })).status, 400);
  assert.equal((await call('GET', '/api/products/999999', { token: userToken })).status, 404);

  assert.equal((await call('DELETE', `/api/products/${productId}`, { token: adminToken })).status, 204);
  assert.equal((await call('GET', `/api/products/${productId}`, { token: userToken })).status, 404);
});
