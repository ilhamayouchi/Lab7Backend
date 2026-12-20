import 'dotenv/config';

if (!process.env.JWT_SECRET) {
  console.error(
    'JWT_SECRET est manquant. Copiez .env.example en .env et renseignez une clé secrète longue et aléatoire.'
  );
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 32) {
  console.warn('Attention : JWT_SECRET fait moins de 32 caractères, la clé est trop faible.');
}

export const config = {
  port: Number(process.env.PORT) || 3000,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME || 'lab6_products'
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h'
  },
  corsOrigins: (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  authRateLimit: Number(process.env.AUTH_RATE_LIMIT) || 100
};
