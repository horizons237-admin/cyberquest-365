/**
 * CyberQuest 365 — generate 365 labs for year 2027 (curriculum)
 */
import type { Category } from '@prisma/client';

export type LabSeedRow = {
  id: string;
  dayOfYear: number;
  month: number;
  dayOfMonth: number;
  title: string;
  description: string;
  category: Category;
  difficulty: number;
  xp: number;
  unlockAt: Date;
  maxScore: number;
};

const YEAR = 2027;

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

export function generateLabs2027(options?: {
  previewUnlockCount?: number;
}): LabSeedRow[] {
  const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cats = Object.keys(STEMS) as Category[];
  const used = new Set<string>();
  const labs: LabSeedRow[] = [];
  let doy = 0;
  const preview = options?.previewUnlockCount ?? 0;
  const now = new Date();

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
        if (k >= bank.length) {
          candidate = `${candidate} — jour ${String(dom).padStart(2, '0')}/${String(month).padStart(2, '0')}`;
        }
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
      let unlockAt = new Date(Date.UTC(YEAR, month - 1, dom, 0, 0, 0));
      if (preview > 0 && doy <= preview) {
        unlockAt = new Date(now.getTime() - (preview - doy) * 86400000);
      }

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
