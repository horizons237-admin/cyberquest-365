# CyberQuest 365

> **Un lab par jour. 365 quêtes pour maîtriser la cyber, l'IA et le DevSecOps.**

Monorepo fullstack — calendrier annuel de 365 quêtes (Q001 → Q365), authentification JWT, XP, grades, leaderboard mensuel / annuel / all-time.

**UI multilingue** : Français · English · Deutsch

## Stack

| Couche | Techno |
|--------|--------|
| Web | React 18 + Vite + Tailwind + lucide-react |
| API | Node.js + Express + Zod + Helmet + rate-limit + pino |
| DB | PostgreSQL 16 + Prisma |
| Auth | JWT access + refresh cookie httpOnly · argon2id |
| Scheduler | node-cron (unlock 00:00 UTC · gel mensuel) |
| DevOps | Docker Compose · Vitest + Supertest |

## Démarrage rapide

```bash
# 1. Cloner
git clone https://github.com/horizons237-admin/cyberquest-365.git
cd cyberquest-365

# 2. Environnement
cp .env.example .env
# Éditer JWT_* secrets (openssl rand -hex 32)

# 3. Dépendances
npm install

# 4. Base de données
docker compose up -d db
npx prisma migrate dev
npx prisma db seed

# 5. Dev
npm run dev
# API → http://localhost:3000
# Web → http://localhost:5173
```

Ou tout en Docker :

```bash
docker compose up -d
```

## Comptes de test (seed)

| Pseudo | Email | Mot de passe | Rôle |
|--------|-------|--------------|------|
| AliceRoot | alice@questers.dev | `Quester123!` | ADMIN |
| BobShell | bob@questers.dev | `Quester123!` | USER |
| … | 18 autres Questers | `Quester123!` | USER |

## Grades

| XP | Grade |
|----|-------|
| 0 – 1 999 | Novice |
| 2 000 – 7 999 | Apprenti Quester |
| 8 000 – 19 999 | Hacker Confirmé |
| 20 000 – 39 999 | Maître des Quêtes |
| 40 000+ | Légende CQ365 |

## Structure

```
apps/
  api/          Express API (auth, labs, me, leaderboard, admin, crons)
  web/          React SPA (calendrier, leaderboard, i18n fr/en/de)
prisma/
  schema.prisma
  seed.ts       365 quêtes + 20 users + soumissions
docker-compose.yml
```

## API (extraits)

- `POST /api/auth/register|login|refresh|logout`
- `GET  /api/labs?month=1` — états locked / unlocked / completed
- `POST /api/labs/:id/submit` — score & XP serveur, anti-triche
- `GET  /api/me` — XP total, grade, XP par catégorie
- `GET  /api/leaderboard?scope=month|year|all`
- `POST /api/admin/*` — labs, unlock, recompute-rankings

Les erreurs exposent des `messageKey` (ex. `error.labLocked`) traduits côté front (fr / en / de).

## Licence

Projet pédagogique — Les Questers.
