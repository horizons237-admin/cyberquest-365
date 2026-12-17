/**
 * CyberQuest 365 — Seed 2027
 * 365 quêtes planifiées + 20 users démo + soumissions
 */
import { PrismaClient, Category, Role } from '@prisma/client';
import argon2 from 'argon2';
import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { canonicalFlag, hashFlag } from '../apps/api/src/utils/labs2027.js';

const prisma = new PrismaClient();
const YEAR = 2027;

const FLAG_SECRET = process.env.FLAG_SECRET ?? '';
const IS_PROD = process.env.NODE_ENV === 'production';
const SEED_PASSWORD = process.env.SEED_PASSWORD ?? (IS_PROD ? '' : 'Quester123!');

function assertSafeToSeed() {
  if (FLAG_SECRET.length < 32) {
    throw new Error('FLAG_SECRET (min 32 chars) is required to seed labs.');
  }
  // The seed wipes all users and progress and creates a demo ADMIN account.
  if (IS_PROD && process.env.SEED_ALLOW_PRODUCTION !== 'true') {
    throw new Error('Refusing to seed in production. Set SEED_ALLOW_PRODUCTION=true to override.');
  }
  if (SEED_PASSWORD.length < 12 && IS_PROD) {
    throw new Error('SEED_PASSWORD (min 12 chars) is required when seeding in production.');
  }
}

type LabRow = {
  id: string;
  dayOfYear: number;
  month: number;
  dayOfMonth: number;
  title: string;
  description: string;
  category: Category;
  difficulty: number;
  xp: number;
  unlockAt: string;
  maxScore: number;
};

function loadLabsFromJson(): LabRow[] | null {
  try {
    const here = dirname(fileURLToPath(import.meta.url));
    const p = join(here, 'data', 'labs-2027.json');
    if (!existsSync(p)) return null;
    return JSON.parse(readFileSync(p, 'utf8')) as LabRow[];
  } catch {
    return null;
  }
}

function generateLabs(): LabRow[] {
  const STEMS: Record<Category, string[]> = {
    WEB: [
      'Méthodes HTTP oubliées', 'En-têtes de sécurité absents', 'Cookie sans HttpOnly',
      'SameSite trop permissif', 'Secret dans localStorage', 'CORS reflété',
      'CSRF sur action sensible', 'IDOR par identifiant prévisible', 'Mass assignment',
      'Upload non filtré', 'Path traversal export', 'SSRF réseau interne',
      'Open redirect post-login', 'XSS réfléchi recherche', 'XSS stocké commentaire',
      'SSTI dans le template', 'Désérialisation non sûre', 'GraphQL introspection',
      'Rate-limit contourné', 'Race condition solde', 'Coupon réutilisé',
      'WebSocket sans auth', 'Clickjacking paiement', 'CSP bypass', 'JWT kid injection',
      'JWT algorithm confusion', 'Refresh token volé', 'Reset password empoisonné',
      'Énumération utilisateurs', 'Panel admin exposé', 'Host header injection',
      'Cache poisoning', 'Request smuggling intro', 'File inclusion locale',
      'XXE simple', 'DOM XSS', 'PostMessage permissif', 'OAuth redirect_uri',
      'Session fixation', 'Privilege escalation horizontale',
    ],
    IA_LLM: [
      'Prompt injection directe', 'Injection via document', 'Fuite du system prompt',
      'Jailbreak par rôle', 'Filtre de sortie contourné', 'Exfiltration encodée',
      'RAG empoisonné', 'Document indexé malveillant', 'Tool-calling abusif',
      'Agent trop privilégié', 'Hallucination exploitée', 'Prompt leak multi-tours',
      'Delimiter confusion', 'Unicode tag smuggling', 'DoS par long contexte',
      'Data poisoning', 'Membership inference', 'Injection dans e-mail',
      'Résumé qui fuit un secret', 'Chaîne d agents compromise', 'Prompt dans les logs',
      'Modération contournée', 'System prompt dans erreur', 'Few-shot hostile',
      'Instruction conflictuelle', 'Base vectorielle non isolée', 'Citation inventée',
      'Tool JSON injection', 'Memory poison agent', 'Output as code execution',
    ],
    AGENTS: [
      'Outils agent trop larges', 'Mémoire persistante non filtrée', 'Boucle d actions infinie',
      'Délégation inter-agents', 'Secret dans le contexte', 'Plugin tiers dangereux',
      'Échappement de sandbox', 'Policy ignorée par le plan', 'Audit trail incomplet',
      'Accès fichier local', 'Orchestrateur sans isolation', 'Session partagée',
      'Retry action sensible', 'Human-in-the-loop contourné', 'Quota token ignoré',
      'Agent et shell distant', 'Inventaire outils cachés', 'Escalade via sous-agent',
      'Prompt système modifiable', 'Timeout absent',
    ],
    CICD: [
      'Secret en clair dans le workflow', 'Pipeline sur fork PR', 'Image non épinglée',
      'Cache de build empoisonné', 'Artefact non signé', 'OIDC mal câblé',
      'Runner auto-hébergé exposé', 'Install script non vérifié', 'Dépendance vulnérable',
      'SBOM manquant', 'Déploiement sans review', 'Variable d env fuitée',
      'Action tierce compromise', 'Registry sans scan', 'Rollback impossible',
      'Tag latest en production', 'Credentials dans logs CI', 'Environnement partagé',
      'Approbation contournée', 'Typosquat dépendance',
    ],
    CLOUD: [
      'IMDS joignable depuis l app', 'Bucket objet public', 'Rôle IAM excessif',
      'Security group ouvert', 'Clé d accès longue durée', 'AssumeRole trop large',
      'Metadata service v1', 'Secrets hors coffre', 'Logs non chiffrés',
      'RBAC Kubernetes permissif', 'Pod privileged', 'Token service account monté',
      'Registry privé ouvert', 'Snapshot exposé', 'ConfigMap secret',
      'Subnet publique par erreur', 'Load balancer sans WAF', 'Backup cross-account',
      'Policy resource star', 'IMDSv2 non forcé',
    ],
    CRYPTO_RESEAU: [
      'TLS ancien accepté', 'Certificat non fiable', 'HSTS absent',
      'Suites faibles', 'Secret JWT court', 'Oracle de padding lab',
      'RNG prévisible', 'Hash mot de passe obsolète', 'DNS rebinding',
      'Trafic secret en clair', 'Pinning contourné', 'mTLS incomplet',
      'Réutilisation de clé', 'Certificat expiré ignoré', 'Diffie-Hellman faible',
      'HMAC mal vérifié', 'Salt absent', 'Biométrie mal stockée',
      'VPN mal segmenté', 'Inspection TLS brisée',
    ],
    AUTRES: [
      'Logs d auth suspects', 'Timeline d incident', 'Intégrité par hash',
      'Règle de détection simple', 'OSINT domaine lab', 'Binaire léger à analyser',
      'Chaîne de confiance', 'Politique de mots de passe', 'Campagne phishing lab',
      'Backup non chiffré', 'Shadow IT', 'Hardening SSH',
      'Checklist CIS simplifiée', 'Tabletop ransomware', 'Indicateurs de compromission',
      'Réponse incident L1', 'Revue de droits lab', 'Segmentation réseau',
      'Bastion exposé', 'Secret dans un ticket',
    ],
  };

  const MONTH: Record<number, { theme: string; cat: Category }> = {
    1: { theme: 'Fondations Web & HTTP', cat: 'WEB' },
    2: { theme: 'Auth, sessions & tokens', cat: 'WEB' },
    3: { theme: 'Injections & logique métier', cat: 'WEB' },
    4: { theme: 'IA / LLM — attaques', cat: 'IA_LLM' },
    5: { theme: 'Agents autonomes', cat: 'AGENTS' },
    6: { theme: 'CI/CD & supply chain', cat: 'CICD' },
    7: { theme: 'Cloud & identité', cat: 'CLOUD' },
    8: { theme: 'Crypto, TLS & réseau', cat: 'CRYPTO_RESEAU' },
    9: { theme: 'Défense & forensics', cat: 'AUTRES' },
    10: { theme: 'Red team appliqué', cat: 'WEB' },
    11: { theme: 'Blue team & détection', cat: 'AUTRES' },
    12: { theme: 'Synthèse expert', cat: 'AUTRES' },
  };

  const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cats = Object.keys(STEMS) as Category[];
  const used = new Set<string>();
  const labs: LabRow[] = [];
  let doy = 0;

  for (let month = 1; month <= 12; month++) {
    const meta = MONTH[month];
    const dim = daysIn(YEAR, month);
    for (let dom = 1; dom <= dim; dom++) {
      doy++;
      const cat: Category =
        (doy * 3 + dom) % 10 < 7 ? meta.cat : cats[(doy + month) % cats.length];
      const bank = STEMS[cat];
      let title = '';
      for (let k = 0; k < bank.length * 3; k++) {
        let candidate = bank[(doy - 1 + k) % bank.length];
        if (k >= bank.length)
          candidate = `${candidate} — jour ${String(dom).padStart(2, '0')}/${String(month).padStart(2, '0')}`;
        if (!used.has(candidate)) {
          title = candidate;
          break;
        }
      }
      if (!title) title = `${bank[0]} — Q${String(doy).padStart(3, '0')}`;
      used.add(title);

      let difficulty = 1 + Math.floor((month - 1) / 3);
      if (dom >= 25) difficulty++;
      if (month >= 10) difficulty++;
      difficulty = Math.max(1, Math.min(5, difficulty));

      const xp = 100 + Math.floor((doy * 400) / 365) + difficulty * 20 + (dom >= 28 ? 50 : 0);
      const unlockAt = new Date(Date.UTC(YEAR, month - 1, dom, 0, 0, 0)).toISOString();

      labs.push({
        id: `Q${String(doy).padStart(3, '0')}`,
        dayOfYear: doy,
        month,
        dayOfMonth: dom,
        title,
        description: `${meta.theme}. Scénario contrôlé pour apprendre « ${title} ». Exploitation uniquement dans le lab.`,
        category: cat,
        difficulty,
        xp,
        unlockAt,
        maxScore: 100,
      });
    }
  }
  return labs;
}

async function seedLabs() {
  const fromFile = loadLabsFromJson();
  const rows = fromFile ?? generateLabs();
  if (rows.length !== 365) throw new Error(`Expected 365 labs, got ${rows.length}`);

  await prisma.submission.deleteMany();
  await prisma.monthlyScore.deleteMany();
  await prisma.lab.deleteMany();

  await prisma.lab.createMany({
    data: rows.map((r) => ({
      id: r.id,
      dayOfYear: r.dayOfYear,
      month: r.month,
      dayOfMonth: r.dayOfMonth,
      title: r.title,
      description: r.description,
      category: r.category,
      difficulty: r.difficulty,
      xp: r.xp,
      unlockAt: new Date(r.unlockAt),
      maxScore: r.maxScore ?? 100,
      flagHash: hashFlag(canonicalFlag(r.id, FLAG_SECRET)),
    })),
  });
  console.log(`  ✓ ${rows.length} labs for ${YEAR} ${fromFile ? '(json)' : '(generated)'}`);
  return rows;
}

const DEMO_USERS = [
  { email: 'alice@questers.dev', pseudo: 'Alice', role: Role.ADMIN },
  { email: 'bob@questers.dev', pseudo: 'Bob', role: Role.USER },
  { email: 'carol@questers.dev', pseudo: 'Carol', role: Role.USER },
  { email: 'dave@questers.dev', pseudo: 'Dave', role: Role.USER },
  { email: 'erin@questers.dev', pseudo: 'Erin', role: Role.USER },
  { email: 'frank@questers.dev', pseudo: 'Frank', role: Role.USER },
  { email: 'grace@questers.dev', pseudo: 'Grace', role: Role.USER },
  { email: 'heidi@questers.dev', pseudo: 'Heidi', role: Role.USER },
  { email: 'ivan@questers.dev', pseudo: 'Ivan', role: Role.USER },
  { email: 'judy@questers.dev', pseudo: 'Judy', role: Role.USER },
  { email: 'kate@questers.dev', pseudo: 'Kate', role: Role.USER },
  { email: 'leo@questers.dev', pseudo: 'Leo', role: Role.USER },
  { email: 'mallory@questers.dev', pseudo: 'Mallory', role: Role.USER },
  { email: 'nick@questers.dev', pseudo: 'Nick', role: Role.USER },
  { email: 'olivia@questers.dev', pseudo: 'Olivia', role: Role.USER },
  { email: 'peggy@questers.dev', pseudo: 'Peggy', role: Role.USER },
  { email: 'quentin@questers.dev', pseudo: 'Quentin', role: Role.USER },
  { email: 'rupert@questers.dev', pseudo: 'Rupert', role: Role.USER },
  { email: 'sybil@questers.dev', pseudo: 'Sybil', role: Role.USER },
  { email: 'trent@questers.dev', pseudo: 'Trent', role: Role.USER },
];

async function seedUsers() {
  const passwordHash = await argon2.hash(SEED_PASSWORD, { type: argon2.argon2id });
  await prisma.user.deleteMany();
  const users = [];
  for (const u of DEMO_USERS) {
    users.push(
      await prisma.user.create({
        data: {
          email: u.email,
          pseudo: u.pseudo,
          passwordHash,
          role: u.role,
          avatarUrl: `https://api.dicebear.com/9.x/identicon/svg?seed=${u.pseudo}`,
        },
      })
    );
  }
  console.log(`  ✓ ${users.length} users${IS_PROD ? '' : ` (password: ${SEED_PASSWORD})`}`);
  return users;
}

async function seedSubmissions(
  users: { id: string }[],
  labs: { id: string; month: number; unlockAt: string | Date; xp: number; maxScore: number }[]
) {
  const now = new Date();
  const unlocked = labs.filter((l) => new Date(l.unlockAt) <= now);
  const pool = unlocked.length > 0 ? unlocked : labs.slice(0, 31);
  const monthlyRows: { userId: string; year: number; month: number; xp: number; labsDone: number }[] = [];

  for (let ui = 0; ui < users.length; ui++) {
    const user = users[ui];
    const count = Math.min(pool.length, 5 + ui * 2 + (ui % 3));
    const byMonth = new Map<string, { xp: number; labsDone: number }>();

    for (let i = 0; i < count; i++) {
      const lab = pool[i];
      const score = 70 + ((ui * 13 + i * 7) % 31);
      const maxScore = lab.maxScore ?? 100;
      const xpEarned = Math.round((lab.xp * score) / maxScore);
      await prisma.submission.create({
        data: { userId: user.id, labId: lab.id, score, xpEarned },
      });
      const unlock = new Date(lab.unlockAt);
      const year = unlock.getUTCFullYear();
      const key = `${year}-${lab.month}`;
      const cur = byMonth.get(key) ?? { xp: 0, labsDone: 0 };
      cur.xp += xpEarned;
      cur.labsDone += 1;
      byMonth.set(key, cur);
    }

    for (const [key, v] of byMonth) {
      const [ys, ms] = key.split('-');
      monthlyRows.push({
        userId: user.id,
        year: Number(ys),
        month: Number(ms),
        xp: v.xp,
        labsDone: v.labsDone,
      });
    }
  }

  if (monthlyRows.length) await prisma.monthlyScore.createMany({ data: monthlyRows });

  const groups = await prisma.monthlyScore.groupBy({ by: ['year', 'month'] });
  for (const g of groups) {
    const rows = await prisma.monthlyScore.findMany({
      where: { year: g.year, month: g.month },
      orderBy: [{ xp: 'desc' }, { labsDone: 'desc' }],
    });
    for (let i = 0; i < rows.length; i++) {
      await prisma.monthlyScore.update({ where: { id: rows[i].id }, data: { rank: i + 1 } });
    }
  }
  console.log(`  ✓ submissions + ${monthlyRows.length} monthly rows`);
}

async function main() {
  console.log(`CyberQuest 365 — seeding ${YEAR}…`);
  assertSafeToSeed();
  const labs = await seedLabs();
  const users = await seedUsers();
  await seedSubmissions(users, labs);
  console.log('✓ Seed 2027 complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
