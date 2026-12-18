import { randomBytes } from 'node:crypto';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { gradeFromXp } from './grades.js';

/**
 * Achievement certificates with a unique public verification code.
 * The code doubles as the certificate number and the /verify/:code path.
 */

export const CERTIFICATE_MIN_LABS = 100;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const CODE_LENGTH = 16;

/** Unambiguous 16-char code (no 0/O, 1/l/I) — safe to read off a printed certificate. */
export function generateCertificateCode(): string {
  const bytes = randomBytes(CODE_LENGTH);
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

export interface CertificateStats {
  labsCompleted: number;
  totalXp: number;
  avgScore: number | null;
  gradeId: string;
}

export interface CertificateData {
  id: string;
  code: string;
  year: number;
  pseudo: string;
  certificateName: string | null;
  labsCompleted: number;
  totalXp: number;
  avgScore: number | null;
  gradeId: string;
  issuedAt: string;
  /** Public URL where the certificate can be verified */
  verifyUrl: string;
}

function toCertificateData(row: {
  id: string;
  code: string;
  year: number;
  pseudo: string;
  certificateName: string | null;
  labsCompleted: number;
  totalXp: number;
  avgScore: number | null;
  gradeId: string;
  issuedAt: Date;
}): CertificateData {
  return {
    id: row.id,
    code: row.code,
    year: row.year,
    pseudo: row.pseudo,
    certificateName: row.certificateName,
    labsCompleted: row.labsCompleted,
    totalXp: row.totalXp,
    avgScore: row.avgScore,
    gradeId: row.gradeId,
    issuedAt: row.issuedAt.toISOString(),
    verifyUrl: `${env.PUBLIC_URL.replace(/\/$/, '')}/verify/${row.code}`,
  };
}

/**
 * Idempotently issue (or return the existing) certificate for the user's season year.
 * The stats snapshot is frozen at issuance — later progress does not change the code.
 */
export async function issueCertificate(userId: string, stats: CertificateStats): Promise<CertificateData> {
  const year = new Date().getUTCFullYear();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

  const existing = await prisma.certificate.findUnique({ where: { userId_year: { userId, year } } });
  if (existing) return toCertificateData(existing);

  const row = await prisma.certificate.create({
    data: {
      userId,
      year,
      code: generateCertificateCode(),
      pseudo: user.pseudo,
      certificateName: user.certificateName,
      labsCompleted: stats.labsCompleted,
      totalXp: stats.totalXp,
      avgScore: stats.avgScore,
      gradeId: stats.gradeId,
    },
  });
  return toCertificateData(row);
}

/** Public verification — no auth. Returns null when the code is unknown. */
export async function verifyCertificate(code: string): Promise<CertificateData | null> {
  const row = await prisma.certificate.findUnique({ where: { code } });
  return row ? toCertificateData(row) : null;
}
