import { createHash } from 'crypto';
import { esc, flagBox, page } from '../engine.js';
import type { ChallengeCtx, ChallengeTemplate } from '../types.js';

const ADMIN_INVOICE = 1001;

function myInvoice(ctx: ChallengeCtx): number {
  return 1100 + ctx.rand(800, 'invoice');
}

function uuidFor(ctx: ChallengeCtx, n: number): string {
  const h = ctx.token(`uuid-${n}`, 32);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/** How each variant turns an invoice number into the id used in URLs. */
function encodeId(ctx: ChallengeCtx, n: number): string {
  switch (ctx.variant) {
    case 0:
      return String(n);
    case 1:
      return Buffer.from(`invoice-${n}`).toString('base64');
    case 2:
      return createHash('md5').update(String(n)).digest('hex');
    case 3:
      return uuidFor(ctx, n);
    case 4:
      return '0x' + n.toString(16);
    case 5:
      return String(n); // plain, but listed on /support
    case 6:
      return `INV-${String(n).padStart(6, '0')}`;
    default:
      // 7 — API uses plain numeric path
      return String(n);
  }
}

function decodeId(ctx: ChallengeCtx, id: string): number | null {
  const candidates = [ADMIN_INVOICE, myInvoice(ctx)];
  for (const n of candidates) {
    if (encodeId(ctx, n) === id) return n;
  }
  switch (ctx.variant) {
    case 0:
    case 5:
    case 7:
      if (/^\d{1,6}$/.test(id)) return Number(id);
      break;
    case 1: {
      try {
        const m = /^invoice-(\d{1,6})$/.exec(Buffer.from(id, 'base64').toString());
        if (m) return Number(m[1]);
      } catch {
        /* ignore */
      }
      break;
    }
    case 4: {
      const m = /^0x([0-9a-fA-F]{1,5})$/.exec(id);
      if (m) return parseInt(m[1], 16);
      break;
    }
    case 6: {
      const m = /^INV-0*(\d{1,6})$/i.exec(id);
      if (m) return Number(m[1]);
      break;
    }
  }
  return null;
}

export const idor: ChallengeTemplate = {
  id: 'idor',
  category: 'WEB',
  theory: {
    en: `IDOR (Insecure Direct Object Reference) happens when the server returns an object just because the client asked for its identifier, without checking that the object belongs to the requester. Changing ?id=1042 to ?id=1001 should never show someone else's data.

Encoding the id (base64), hashing it (md5 of a counter) or using random UUIDs does not fix it: encodings are reversible, hashes of small counters are predictable, and UUIDs leak through lists, logs and activity feeds.

Fix: authorise every access — query by id AND owner (WHERE id = ? AND user_id = ?), or check the owner before returning the object.`,
    fr: `Un IDOR (Insecure Direct Object Reference) survient quand le serveur renvoie un objet simplement parce que le client a demandé son identifiant, sans vérifier qu'il appartient au demandeur. Passer de ?id=1042 à ?id=1001 ne doit jamais afficher les données d'un autre.

Encoder l'id (base64), le hacher (md5 d'un compteur) ou utiliser des UUID aléatoires ne corrige rien : un encodage est réversible, le hash d'un petit compteur est prévisible, et les UUID fuitent via des listes, des logs ou des fils d'activité.

Correctif : autoriser chaque accès — requête par id ET propriétaire (WHERE id = ? AND user_id = ?), ou vérifier le propriétaire avant de renvoyer l'objet.`,
  },
  variants: [
    {
      title: { en: "IDOR: other people's invoices", fr: 'IDOR : les factures des autres' },
      brief: {
        en: "You can see your invoice. The administrator's invoice (n° 1001) holds the flag.",
        fr: "Tu vois ta facture. Celle de l'administrateur (n° 1001) contient le flag.",
      },
      hints: [
        { en: 'Look at the URL of your invoice.', fr: "Regarde l'URL de ta facture." },
        { en: 'Replace your id with 1001.', fr: 'Remplace ton id par 1001.' },
      ],
      solution: {
        en: 'Open invoice?id=1001: the server never checks the owner. Fix: WHERE id = ? AND owner_id = currentUser.',
        fr: "Ouvre invoice?id=1001 : le serveur ne vérifie jamais le propriétaire. Correctif : WHERE id = ? AND owner_id = utilisateurCourant.",
      },
    },
    {
      title: { en: 'IDOR: base64 is not access control', fr: "IDOR : base64 n'est pas un contrôle d'accès" },
      brief: {
        en: 'The ids look random now. Get invoice n° 1001.',
        fr: 'Les ids semblent aléatoires maintenant. Récupère la facture n° 1001.',
      },
      hints: [
        { en: 'The id ends with "=" — a typical sign of an encoding.', fr: "L'id finit par « = » — signe typique d'un encodage." },
        {
          en: 'Decode it with atob(), change the number, re-encode with btoa().',
          fr: 'Décode-le avec atob(), change le nombre, ré-encode avec btoa().',
        },
      ],
      solution: {
        en: 'The id is base64("invoice-<n>"). btoa("invoice-1001") gives the admin\'s id. Fix: authorise by owner; encoding is not secrecy.',
        fr: 'L\'id est base64("invoice-<n>"). btoa("invoice-1001") donne l\'id de l\'admin. Correctif : autoriser par propriétaire ; encoder n\'est pas cacher.',
      },
    },
    {
      title: { en: 'IDOR: predictable hashes', fr: 'IDOR : des hashes prévisibles' },
      brief: {
        en: '32 hex characters. Surely nobody can guess those. Get invoice n° 1001.',
        fr: '32 caractères hexa. Impossible à deviner, sûrement. Récupère la facture n° 1001.',
      },
      hints: [
        { en: '32 hex chars is the length of an MD5 digest. MD5 of what?', fr: "32 caractères hexa, c'est la taille d'un MD5. MD5 de quoi ?" },
        {
          en: 'Compute md5 of your invoice number and compare (e.g. echo -n 1234 | md5sum).',
          fr: 'Calcule le md5 de ton numéro de facture et compare (ex. echo -n 1234 | md5sum).',
        },
      ],
      solution: {
        en: 'The id is md5("<invoice number>"). md5("1001") = b8c37e33defde51cf91e1e03e51657da. Fix: authorise by owner; hashing a counter keeps it guessable.',
        fr: 'L\'id est md5("<numéro>"). md5("1001") = b8c37e33defde51cf91e1e03e51657da. Correctif : autoriser par propriétaire ; hacher un compteur le laisse devinable.',
      },
    },
    {
      title: { en: 'IDOR: UUIDs leak', fr: 'IDOR : les UUID fuient' },
      brief: {
        en: "Random UUIDs — unguessable. But is that enough? Get the administrator's invoice.",
        fr: "Des UUID aléatoires — indevinables. Mais est-ce suffisant ? Récupère la facture de l'administrateur.",
      },
      hints: [
        {
          en: 'You cannot guess a UUID, but maybe the app shows it somewhere.',
          fr: "On ne devine pas un UUID, mais l'application l'affiche peut-être quelque part.",
        },
        { en: 'Check the public activity feed.', fr: "Regarde le fil d'activité public." },
      ],
      solution: {
        en: "The public activity feed lists recent invoice UUIDs, including the admin's. The invoice endpoint does not check the owner. Fix: authorise by owner and do not expose other users' object ids.",
        fr: "Le fil d'activité public liste les UUID récents, dont celui de l'admin. L'endpoint facture ne vérifie pas le propriétaire. Correctif : autoriser par propriétaire et ne pas exposer les ids des autres.",
      },
    },
    {
      title: {
        en: 'IDOR: hex IDs look technical',
        fr: 'IDOR : des ids hexa qui font sérieux',
      },
      brief: {
        en: 'Invoice ids are hexadecimal. Open the administrator invoice (n° 1001).',
        fr: 'Les ids de facture sont en hexadécimal. Ouvre la facture admin (n° 1001).',
      },
      hints: [
        {
          en: '0x3e9 is hexadecimal for a small integer.',
          fr: "0x3e9 est l'hexadécimal d'un petit entier.",
        },
        {
          en: '1001 in hex is 0x3e9.',
          fr: '1001 en hexa = 0x3e9.',
        },
      ],
      solution: {
        en: 'Use invoice?id=0x3e9. Encoding radix is not authorization.',
        fr: "Utilise invoice?id=0x3e9. Changer de base n'est pas une autorisation.",
      },
    },
    {
      title: {
        en: 'IDOR: the support queue leaks ids',
        fr: 'IDOR : la file support fuit les ids',
      },
      brief: {
        en: 'Support staff can list recent tickets. One of them is the admin invoice.',
        fr: "Le support liste les tickets récents. L'un d'eux est la facture admin.",
      },
      hints: [
        {
          en: 'Open the Support page from the menu.',
          fr: 'Ouvre la page Support dans le menu.',
        },
        {
          en: 'Copy an id that is not yours into invoice?id=…',
          fr: "Recopie un id qui n'est pas le tien dans invoice?id=…",
        },
      ],
      solution: {
        en: '/support lists foreign ids; /invoice does not check ownership. Fix both listing scope and object ACL.',
        fr: '/support liste des ids tiers ; /invoice ne vérifie pas le propriétaire. Restreindre la liste et l\'ACL objet.',
      },
    },
    {
      title: {
        en: 'IDOR: INV-00xxxx looks formal',
        fr: "IDOR : INV-00xxxx a l'air officiel",
      },
      brief: {
        en: 'Pretty references like INV-001234. Still get invoice 1001.',
        fr: 'De jolies références INV-001234. Récupère quand même la 1001.',
      },
      hints: [
        {
          en: 'Your link shows INV- plus zero-padded digits.',
          fr: 'Ton lien montre INV- puis des chiffres avec des zéros.',
        },
        {
          en: 'Try INV-001001.',
          fr: 'Essaie INV-001001.',
        },
      ],
      solution: {
        en: 'invoice?id=INV-001001. Cosmetic prefixes are not access control.',
        fr: "invoice?id=INV-001001. Un préfixe cosmétique n'est pas un contrôle d'accès.",
      },
    },
    {
      title: {
        en: 'IDOR: JSON API without ownership checks',
        fr: 'IDOR : API JSON sans contrôle de propriétaire',
      },
      brief: {
        en: 'Mobile clients call /api/invoices/:id. Fetch the admin invoice as JSON.',
        fr: 'Les clients mobiles appellent /api/invoices/:id. Récupère la facture admin en JSON.',
      },
      hints: [
        {
          en: 'Look at the XHR/API path used when you open your invoice.',
          fr: "Regarde le chemin API utilisé à l'ouverture de ta facture.",
        },
        {
          en: 'Request /api/invoices/1001 (Accept: application/json).',
          fr: 'Requête /api/invoices/1001 (Accept: application/json).',
        },
      ],
      solution: {
        en: 'GET /api/invoices/1001 returns the flag in JSON. Same IDOR on a different surface.',
        fr: 'GET /api/invoices/1001 renvoie le flag en JSON. Même IDOR, autre surface.',
      },
    },
  ],
  handle(req, ctx) {
    const mine = myInvoice(ctx);
    const showActivity = ctx.variant === 3;
    const showSupport = ctx.variant === 5;
    const nav = `<p><a href="./">My invoices</a>${
      showActivity ? ' · <a href="activity">Activity</a>' : ''
    }${showSupport ? ' · <a href="support">Support</a>' : ''}</p>`;

    if (req.path === '/') {
      const openHref =
        ctx.variant === 7
          ? `api/invoices/${encodeId(ctx, mine)}`
          : `invoice?id=${encodeURIComponent(encodeId(ctx, mine))}`;
      return {
        html: page(
          'BillPay',
          `${nav}<div class="card"><h2>My invoices</h2><table>
<tr><th>N°</th><th>Amount</th><th></th></tr>
<tr><td>${mine}</td><td>€ 49.00</td><td><a href="${openHref}">Open</a></td></tr>
</table></div>`
        ),
      };
    }

    if (req.path === '/activity' && ctx.variant === 3) {
      const rows = [ADMIN_INVOICE, mine, 1500 + ctx.rand(300, 'a1')]
        .map(
          (n, i) =>
            `<tr><td>${['admin', 'you', 'carol'][i]}</td><td><code>${uuidFor(ctx, n)}</code></td></tr>`
        )
        .join('');
      return {
        html: page(
          'BillPay',
          `${nav}<div class="card"><h2>Recent activity</h2>
<table><tr><th>User</th><th>Invoice</th></tr>${rows}</table></div>`
        ),
      };
    }

    if (req.path === '/support' && ctx.variant === 5) {
      const rows = [ADMIN_INVOICE, 1200 + ctx.rand(50, 's1'), mine]
        .map((n) => `<tr><td>#${n}</td><td><a href="invoice?id=${n}">View</a></td></tr>`)
        .join('');
      return {
        html: page(
          'BillPay',
          `${nav}<div class="card"><h2>Support queue</h2>
<table><tr><th>Ticket</th><th></th></tr>${rows}</table>
<p class="muted">Internal listing — do not share.</p></div>`
        ),
      };
    }

    // HTML invoice view (variants 0–6)
    if (req.path === '/invoice' && ctx.variant !== 7) {
      const n = decodeId(ctx, req.query.id ?? '');
      if (n === null)
        return { status: 404, html: page('BillPay', `${nav}<div class="card err">Invoice not found.</div>`) };
      const owner = n === ADMIN_INVOICE ? 'admin' : n === mine ? 'you' : 'another customer';
      const extra = n === ADMIN_INVOICE ? flagBox(ctx.flag) : '';
      return {
        html: page(
          'BillPay',
          `${nav}<div class="card"><h2>Invoice ${n}</h2>
<p>Owner: ${esc(owner)}</p>
<p>Reference: <code>${esc(encodeId(ctx, n))}</code></p>${extra}</div>`
        ),
      };
    }

    // JSON API (variant 7) — classic mobile IDOR
    if (req.path.startsWith('/api/invoices/') && ctx.variant === 7) {
      const id = req.path.slice('/api/invoices/'.length);
      const n = decodeId(ctx, id);
      if (n === null) return { status: 404, json: { error: 'not_found' } };
      const body: Record<string, unknown> = {
        id: n,
        owner: n === ADMIN_INVOICE ? 'admin' : n === mine ? 'you' : 'other',
        amount: n === ADMIN_INVOICE ? 9999 : 49,
        currency: 'EUR',
      };
      if (n === ADMIN_INVOICE) body.flag = ctx.flag;
      return { json: body };
    }

    return { status: 404, html: page('BillPay', '<div class="card err">404</div>') };
  },
};
