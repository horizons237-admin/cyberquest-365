# CyberQuest 365

> **Un lab par jour. 365 quêtes pour maîtriser la cyber, l'IA et le DevSecOps.**  
> One lab a day. 365 quests to master cyber, AI and DevSecOps.  
> Ein Lab pro Tag. 365 Quests für Cyber, KI und DevSecOps.

Monorepo fullstack — calendrier annuel de 365 quêtes (`Q001` → `Q365`), authentification JWT, XP, grades, leaderboard mensuel / annuel / all-time.

**UI** : Français · English · Deutsch (switcher dans le header)

---

## Stack

| Couche | Techno |
|--------|--------|
| Web | React 18 + Vite + Tailwind + lucide-react |
| API | Node.js + Express + Zod + Helmet + rate-limit + pino |
| DB | PostgreSQL 16 + Prisma |
| Auth | JWT access + refresh cookie httpOnly · argon2id |
| Scheduler | node-cron (unlock 00:00 UTC · gel mensuel) |
| Tests | Vitest + Supertest |
| DevOps | Docker Compose |

---

## Démarrage local

```bash
git clone https://github.com/horizons237-admin/cyberquest-365.git
cd cyberquest-365

cp .env.example .env
# openssl rand -hex 32  → JWT secrets + FLAG_SECRET

npm install
docker compose up -d db
npx prisma migrate dev
npx prisma db seed
npm run dev
# API → http://localhost:3000 | Web → http://localhost:5173
```

## Comptes de test

Password: `Quester123!` (override with `SEED_PASSWORD`) — Alice (ADMIN), Bob, … Trent (USER).
The seed wipes all data and refuses to run with `NODE_ENV=production` unless `SEED_ALLOW_PRODUCTION=true` and `SEED_PASSWORD` are set.

## Flags

Each lab flag is derived server-side: `CQ365{HMAC-SHA256(FLAG_SECRET, labId)[0..32]}`. Only its SHA-256 hash is stored.
The score is computed by the server; clients only send the flag.
Admins get the flag to embed in a lab environment with `GET /api/admin/labs/:id/flag`.

## i18n

UI fully translated fr / en / de — locales in `apps/web/src/i18n/locales/`.

## Structure

See repository tree: `apps/api`, `apps/web`, `prisma/`, `docker-compose.yml`.

## Licence

Les Questers — pedagogical project.
