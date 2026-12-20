import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { config } from '../config/env.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

export const register = async (req, res) => {
  const { username, email, password } = req.body;

  const [existing] = await pool.execute('SELECT id FROM users WHERE email = ? OR username = ?', [email, username]);
  if (existing.length > 0) {
    return res.status(409).json({ error: 'User already exists' });
  }

  const hashedPassword = await hashPassword(password);
  // Le rôle n'est jamais lu depuis le body : tout nouveau compte est USER (valeur par défaut SQL).
  const [result] = await pool.execute('INSERT INTO users (username, email, password) VALUES (?, ?, ?)', [
    username,
    email,
    hashedPassword
  ]);

  res.status(201).json({ message: 'User created successfully', id: result.insertId });
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  const [users] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
  // Même message pour "email inconnu" et "mauvais mot de passe" : on ne révèle pas quels comptes existent.
  if (users.length === 0) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const user = users[0];
  const isMatch = await verifyPassword(password, user.password);
  if (!isMatch) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ id: user.id, role: user.role }, config.jwt.secret, {
    algorithm: 'HS256',
    expiresIn: config.jwt.expiresIn
  });

  res.json({ token, role: user.role });
};

export const getMe = async (req, res) => {
  const userId = req.user.id; // injecté par le middleware authenticate

  const [users] = await pool.execute('SELECT id, username, email, role, created_at FROM users WHERE id = ?', [userId]);

  if (users.length === 0) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json(users[0]);
};
