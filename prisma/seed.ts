/**
 * CyberQuest 365 — Prisma seed (compact)
 * 365 unique labs + 20 demo users + simulated submissions
 */
import { PrismaClient, Category, Role } from '@prisma/client';
import argon2 from 'argon2';

const prisma = new PrismaClient();

const CATEGORIES: Category[] = [
  'WEB',
  'IA_LLM',
  'AGENTS',
  'CICD',
  'CLOUD',
  'CRYPTO_RESEAU',
  'AUTRES',
];

const CATEGORY_WEIGHTS = [30, 25, 15, 12, 8, 6, 4];

const TITLE_STEMS: Record<Category, string[]> = {
  WEB: [
    'XSS',
    'SQLi',
    'IDOR',
    'CSRF',
    'SSRF',
    'JWT none',
    'Path traversal',
    'Open redirect',
    'Clickjacking',
    'CORS misconfig',
  ],
  IA_LLM: [
    'Prompt injection',
    'Indirect injection',
    'Filter bypass',
    'System prompt leak',
    'Jailbreak',
    'Tool abuse',
    'RAG poisoning',
    'Output filter',
  ],
  AGENTS: [
    'Agent tools',
    'Agent memory',
    'Multi-agent',
    'Agent authz',
    'Agent exfil',
    'Agent chain',
  ],
  CICD: [
    'Pipeline secrets',
    'Supply chain',
    'Unsafe runner',
    'Artifact poison',
    'OIDC trust',
  ],
  CLOUD: ['IMDS SSRF', 'S3 ACL', 'IAM escalate', 'K8s RBAC', 'Metadata'],
  CRYPTO_RESEAU: ['Weak JWT', 'TLS downgrade', 'Padding oracle', 'DNS rebind'],
  AUTRES: ['Forensics', 'OSINT', 'Reverse', 'Log analysis'],
};

function pickCategory(dayOfYear: number): Category {
  const total = CATEGORY_WEIGHTS.reduce((s, w) => s + w, 0);
  let slot = (dayOfYear * 17 + 7) % total;
  for (let i = 0; i < CATEGORIES.length; i++) {
    if (slot < CATEGORY_WEIGHTS[i]) return CATEGORIES[i];
    slot -= CATEGORY_WEIGHTS[i];
  }
  return 'WEB';
}

function difficultyForMonth(month: number): number {
  if (month <= 3) return 1 + (month % 2);
  if (month <= 6) return 2 + (month % 2);
  if (month <= 9) return 3 + (month % 2);
  return 4 + (month % 2 === 0 ? 1 : 0);
}

function xpForDay(dayOfYear: number, dayOfMonth: number): number {
  const base = Math.round(100 + (dayOfYear / 365) * 400);
  return base + (dayOfMonth >= 28 ? 50 : 0);
}

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function dateFromDayOfYear(year: number, dayOfYear: number) {
  let remaining = dayOfYear;
  for (let m = 0; m < 12; m++) {
    if (remaining <= DAYS_IN_MONTH[m]) {
      return {
        month: m + 1,
        dayOfMonth: remaining,
        date: new Date(Date.UTC(year, m, remaining, 0, 0, 0)),
      };
    }
    remaining -= DAYS_IN_MONTH[m];
  }
  return {
    month: 12,
    dayOfMonth: 31,
    date: new Date(Date.UTC(year, 11, 31, 0, 0, 0)),
  };
}

function titleFor(dayOfYear: number, category: Category): string {
  const stems = TITLE_STEMS[category];
  const stem = stems[(dayOfYear - 1) % stems.length];
  const variant = Math.floor((dayOfYear - 1) / stems.length) + 1;
  return variant > 1 ? `${stem} — variante ${variant}` : stem;
}

async function seedLabs() {
  const year = new Date().getUTCFullYear();
  const labs = [];
  for (let d = 1; d <= 365; d++) {
    const { month, dayOfMonth, date } = dateFromDayOfYear(year, d);
    const category = pickCategory(d);
    const difficulty = Math.min(5, Math.max(1, difficultyForMonth(month)));
    const xp = xpForDay(d, dayOfMonth);
    const id = `Q${String(d).padStart(3, '0')}`;
    labs.push({
      id,
      dayOfYear: d,
      month,
      dayOfMonth,
      title: titleFor(d, category),
      description: `Quête ${id} (${category}) — jour ${dayOfMonth}/${month}.`,
      category,
      difficulty,
      xp,
      unlockAt: date,
      maxScore: 100,
    });
  }
  await prisma.lab.deleteMany();
  await prisma.lab.createMany({ data: labs });
  console.log(`  ✓ ${labs.length} labs`);
  return labs;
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
  const passwordHash = await argon2.hash('Quester123!', { type: argon2.argon2id });
  await prisma.submission.deleteMany();
  await prisma.monthlyScore.deleteMany();
  await prisma.user.deleteMany();

  const users = [];
  for (const u of DEMO_USERS) {
    const user = await prisma.user.create({
      data: {
        email: u.email,
        pseudo: u.pseudo,
        passwordHash,
        role: u.role,
        avatarUrl: `https://api.dicebear.com/9.x/identicon/svg?seed=${u.pseudo}`,
      },
    });
    users.push(user);
  }
  console.log(`  ✓ ${users.length} users (password: Quester123!)`);
  return users;
}

async function seedSubmissions(
  users: { id: string }[],
  labs: { id: string; month: number; unlockAt: Date; xp: number; maxScore: number }[]
) {
  const now = new Date();
  const unlocked = labs.filter((l) => l.unlockAt <= now);
  const monthlyRows: {
    userId: string;
    year: number;
    month: number;
    xp: number;
    labsDone: number;
  }[] = [];

  for (let ui = 0; ui < users.length; ui++) {
    const user = users[ui];
    const count = Math.min(unlocked.length, 5 + ui * 3 + (ui % 4));
    const totalByMonth = new Map<string, { xp: number; labsDone: number }>();

    for (let i = 0; i < count; i++) {
      const lab = unlocked[i];
      const score = 70 + ((ui * 13 + i * 7) % 31);
      const xpEarned = Math.round((lab.xp * score) / lab.maxScore);
      await prisma.submission.create({
        data: {
          userId: user.id,
          labId: lab.id,
          score,
          xpEarned,
        },
      });
      const year = lab.unlockAt.getUTCFullYear();
      const key = `${year}-${lab.month}`;
      const cur = totalByMonth.get(key) ?? { xp: 0, labsDone: 0 };
      cur.xp += xpEarned;
      cur.labsDone += 1;
      totalByMonth.set(key, cur);
    }

    for (const [key, v] of totalByMonth) {
      const [yearStr, monthStr] = key.split('-');
      monthlyRows.push({
        userId: user.id,
        year: Number(yearStr),
        month: Number(monthStr),
        xp: v.xp,
        labsDone: v.labsDone,
      });
    }
  }

  if (monthlyRows.length) {
    await prisma.monthlyScore.createMany({ data: monthlyRows });
  }

  const groups = await prisma.monthlyScore.groupBy({ by: ['year', 'month'] });
  for (const g of groups) {
    const rows = await prisma.monthlyScore.findMany({
      where: { year: g.year, month: g.month },
      orderBy: [{ xp: 'desc' }, { labsDone: 'desc' }],
    });
    for (let i = 0; i < rows.length; i++) {
      await prisma.monthlyScore.update({
        where: { id: rows[i].id },
        data: { rank: i + 1 },
      });
    }
  }
  console.log(`  ✓ submissions + ${monthlyRows.length} monthly scores ranked`);
}

async function main() {
  console.log('CyberQuest 365 — seeding database…');
  const labs = await seedLabs();
  const users = await seedUsers();
  await seedSubmissions(users, labs);
  console.log('✓ Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
