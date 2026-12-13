# Joya Fleet backend

NestJS and PostgreSQL provide bilingual content management, uploads stored on the server, and demo-request tracking. Node.js 22 and npm are required for local development.

Copy `.env.example` to `.env`. Set the PostgreSQL connection string, an absolute writable directory for uploads, and the admin password hash. To generate the hash in PowerShell, run:

```powershell
Read-Host "Admin password" -MaskInput | node scripts/admin-password-hash.mjs
```

```bash
npm ci
npm run migrate
npm run build
node --env-file=.env scripts/seed-blog.mjs
node --env-file=.env dist/main.js
```

The API listens on `http://127.0.0.1:4000` by default. The import uses bundled bilingual articles and skips translations already managed in the database.

The demo form stores requests in PostgreSQL for follow-up in the admin panel. The contact and blog newsletter forms store one opt-in per normalized email with its signup language and consent timestamp. PostgreSQL is the intake destination. A mailing provider and delivery workflow must be configured separately before sending newsletters.

For Docker Compose, supply `POSTGRES_PASSWORD` (URL-safe) and `JOYAFLEET_ADMIN_PASSWORD_HASH` in a server-side environment file. Build the API image first because the migration and blog initialization job uses the same image.

```bash
docker compose --env-file /etc/joyafleet/compose.env build api
docker compose --env-file /etc/joyafleet/compose.env up -d --wait
```

The API is published on loopback. PostgreSQL and uploaded files are stored in the Compose volumes `joya-postgres` and `joya-media`. For combined frontend and backend deployment, see `deploy.sh` and `deploy.md` in the frontend repository.
