-- LAB 7 - Script de création de la base
CREATE DATABASE IF NOT EXISTS lab6_products CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lab6_products;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('USER', 'ADMIN') NOT NULL DEFAULT 'USER',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table produits (reprise minimale du LAB 6)
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  quantity INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Créer un administrateur :
--   Option 1 (recommandée) : npm run seed:admin   (crée admin@test.com / 123456)
--   Option 2 : s'inscrire via POST /api/auth/register puis promouvoir le compte :
--   UPDATE users SET role = 'ADMIN' WHERE email = 'admin@test.com';
