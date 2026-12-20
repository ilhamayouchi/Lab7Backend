# LAB 7 - API REST sécurisée par JWT (Node.js, Express, MySQL)

Authentification stateless par **JSON Web Token**, mots de passe hachés avec **bcrypt**,
contrôle d'accès par rôles (**RBAC** : USER / ADMIN) sur l'API produits du LAB 6.

Stack : Node.js 18+, Express, mysql2, bcrypt, jsonwebtoken, express-validator, cors, dotenv, express-rate-limit.

## Installation

```bash
npm install
cp .env.example .env        # Windows : copy .env.example .env
```

Éditer `.env` : mettre le mot de passe MySQL (`DB_PASSWORD`) et une clé `JWT_SECRET` longue et aléatoire :

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

## Base de données

Exécuter `sql/schema.sql` dans MySQL Workbench (ou `mysql -u root -p < sql/schema.sql`).
Il crée la base `lab6_products` avec les tables `users` et `products`.

Créer un compte administrateur (`admin@test.com` / `123456`) :

```bash
npm run seed:admin
```

## Lancer

```bash
npm start        # ou npm run dev (rechargement automatique)
```

L'API écoute sur `http://localhost:3000`. Si MySQL est inaccessible, le démarrage s'arrête avec un message explicite.

## Endpoints

| Méthode | URL | Accès | Succès | Erreurs |
|---|---|---|---|---|
| POST | `/api/auth/register` | public | 201 | 400, 409 |
| POST | `/api/auth/login` | public | 200 + `token` | 400, 401 |
| GET | `/api/auth/me` | token | 200 | 401, 403 |
| GET | `/api/products`, `/api/products/:id` | USER ou ADMIN | 200 | 401, 403, 404 |
| POST | `/api/products` | ADMIN | 201 | 400, 401, 403, 409 |
| PUT | `/api/products/:id` | ADMIN | 200 | 400, 401, 403, 404, 409 |
| DELETE | `/api/products/:id` | ADMIN | 204 | 401, 403, 404 |

- **401** : token absent, ou identifiants de connexion incorrects.
- **403** : token invalide/expiré, ou rôle insuffisant (comme dans l'énoncé du TP).
- **409** : email/username ou nom de produit déjà utilisé.

### Exemples curl

```bash
curl -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" \
  -d '{"username":"alice","email":"alice@test.com","password":"secret123"}'

curl -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","password":"123456"}'

curl http://localhost:3000/api/auth/me -H "Authorization: Bearer <VOTRE_TOKEN>"
```

## Tests

- **Automatisés** : `npm test` (7 tests d'intégration ; nécessite MySQL, la base créée et `.env`).
  Ils créent leurs propres utilisateurs/produits et les suppriment à la fin.
- **Postman** : importer `postman/LAB7 - JWT Auth API.postman_collection.json` et
  `postman/LAB7 Local.postman_environment.json`, sélectionner l'environnement `LAB7 Local`,
  lancer `npm run seed:admin` puis exécuter la collection avec le Collection Runner
  (21 requêtes, ordre des dossiers à respecter). Les tokens sont stockés automatiquement dans l'environnement.

## Architecture

```
src/
├── app.js                 Express : CORS, JSON, rate limit, routes, erreurs
├── server.js              Vérifie MySQL puis démarre le serveur
├── config/ env.js, db.js  Variables d'environnement, pool MySQL
├── controllers/           authController, productController
├── middleware/            auth (authenticate, authorize), validators, errorHandler
├── routes/                authRoutes, productRoutes
└── utils/                 password (bcrypt), asyncHandler
sql/schema.sql   scripts/seedAdmin.js   tests/api.test.js   postman/
```

## Anatomie d'un JWT

Un JWT est composé de trois parties Base64URL séparées par des points : `header.payload.signature`.

- **Header** : algorithme de signature (`{"alg":"HS256","typ":"JWT"}`).
- **Payload** : les claims. Ici `{ "id": 5, "role": "ADMIN", "iat": ..., "exp": ... }`.
  Il est **encodé, pas chiffré** : n'y mettre aucune donnée sensible (jamais de mot de passe).
- **Signature** : HMAC-SHA256 de `header.payload` avec `JWT_SECRET`. Toute modification du payload
  invalide la signature ; le serveur la recalcule à chaque requête.

## Authentification stateless

Aucune session n'est stockée côté serveur : l'identité et le rôle voyagent dans le token, envoyé dans
`Authorization: Bearer <token>`. Le serveur vérifie seulement la signature et la date d'expiration (`1h`),
ce qui permet de multiplier les instances sans partage de session.
Limite : un token émis reste valide jusqu'à son expiration (pas de révocation immédiate). C'est pourquoi on utilise
des access tokens courts, complétés en production par des refresh tokens (exercice avancé, non implémenté ici).

## Mesures de sécurité en place

- Mots de passe hachés avec bcrypt (10 tours, sel aléatoire) ; jamais renvoyés par l'API.
- Requêtes SQL préparées (`?`) : pas d'injection SQL.
- Le **rôle n'est jamais lu depuis le body** de `/register` : tout nouveau compte est USER.
- Même réponse `Invalid credentials` pour un email inconnu et un mauvais mot de passe.
- `JWT_SECRET` obligatoire (l'application refuse de démarrer sans) ; vérification limitée à l'algorithme HS256.
- Validation des entrées (express-validator), taille du body limitée à 10 ko.
- Limitation de débit sur login/register (`AUTH_RATE_LIMIT`), CORS restreint via `CORS_ORIGIN`.
- `.env` exclu de Git (`.gitignore`) ; fournir uniquement `.env.example`.
- En production : HTTPS obligatoire pour protéger les tokens en transit.

## Comparaison avec Spring Security (LAB 4)

| | Spring Security | Express (ce TP) |
|---|---|---|
| Configuration | Déclarative (beans, `SecurityFilterChain`) | Middlewares écrits à la main |
| Filtre JWT | `OncePerRequestFilter` | `authenticate` |
| Rôles | `@PreAuthorize`, `hasRole` | `authorize('ADMIN')` |
| Hachage | `BCryptPasswordEncoder` | `bcrypt` |
| CSRF / sessions | Gérés par le framework | Inutiles en stateless avec header Bearer |

Les concepts sont identiques (authentification = qui êtes-vous, autorisation = que pouvez-vous faire) ;
Spring fournit plus de choses prêtes à l'emploi, Express demande plus de code explicite mais reste très léger.

## Problèmes fréquents

| Message | Cause / solution |
|---|---|
| `JWT_SECRET est manquant` | Le fichier `.env` n'existe pas : copier `.env.example` |
| `Connexion MySQL impossible (ER_ACCESS_DENIED_ERROR)` | Mauvais `DB_USER` / `DB_PASSWORD` dans `.env` |
| `ER_BAD_DB_ERROR` / `Table ... doesn't exist` | `sql/schema.sql` pas encore exécuté |
| `ECONNREFUSED` | MySQL n'est pas démarré |
| `403 Invalid or expired token` | Token expiré (1 h) ou mal copié : se reconnecter |
| `429 Too many requests` | Limite de débit atteinte : attendre ou augmenter `AUTH_RATE_LIMIT` |
