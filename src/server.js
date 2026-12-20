import { config } from './config/env.js';
import pool from './config/db.js';
import app from './app.js';

try {
  await pool.query('SELECT 1');
} catch (err) {
  console.error(`Connexion MySQL impossible (${err.code}) : ${err.message}`);
  console.error('Vérifiez DB_HOST, DB_USER, DB_PASSWORD et DB_NAME dans le fichier .env, et que MySQL est démarré.');
  process.exit(1);
}

app.listen(config.port, () => {
  console.log(`API démarrée sur http://localhost:${config.port}`);
});
