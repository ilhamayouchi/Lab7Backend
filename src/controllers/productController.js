import pool from '../config/db.js';

const findProduct = async (id) => {
  const [rows] = await pool.execute('SELECT * FROM products WHERE id = ?', [id]);
  return rows[0];
};

export const listProducts = async (req, res) => {
  const [rows] = await pool.execute('SELECT * FROM products ORDER BY id');
  res.json(rows);
};

export const getProduct = async (req, res) => {
  const product = await findProduct(req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json(product);
};

export const createProduct = async (req, res) => {
  const { name, description = null, price, quantity } = req.body;
  const [result] = await pool.execute(
    'INSERT INTO products (name, description, price, quantity) VALUES (?, ?, ?, ?)',
    [name, description, price, quantity]
  );
  res.status(201).json(await findProduct(result.insertId));
};

export const updateProduct = async (req, res) => {
  const { id } = req.params;
  if (!(await findProduct(id))) {
    return res.status(404).json({ error: 'Product not found' });
  }
  const { name, description = null, price, quantity } = req.body;
  await pool.execute('UPDATE products SET name = ?, description = ?, price = ?, quantity = ? WHERE id = ?', [
    name,
    description,
    price,
    quantity,
    id
  ]);
  res.json(await findProduct(id));
};

export const deleteProduct = async (req, res) => {
  const { id } = req.params;
  if (!(await findProduct(id))) {
    return res.status(404).json({ error: 'Product not found' });
  }
  await pool.execute('DELETE FROM products WHERE id = ?', [id]);
  res.status(204).send();
};
