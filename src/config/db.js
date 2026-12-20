import mysql from 'mysql2/promise';
import { config } from './env.js';

const pool = mysql.createPool({
  ...config.db,
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true // renvoie DECIMAL (price) en nombre et non en chaîne
});

export default pool;
