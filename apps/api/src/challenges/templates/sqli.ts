import { esc, flagBox, page } from '../engine.js';
import { selectWhere, SqlError } from '../miniSql.js';
import type { ChallengeCtx, ChallengeTemplate } from '../types.js';

function users(ctx: ChallengeCtx) {
  return [
    { id: 1, username: 'admin', password: ctx.token('admin-pw', 20), role: 'admin' },
    { id: 2, username: 'alice', password: ctx.token('alice-pw', 20), role: 'user' },
    { id: 3, username: 'guest', password: 'guest', role: 'user' },
  ];
}

const stripComments = (s: string) => s.replace(/--|#|\/\*|\*\//g, '');

/** Per-variant "security" applied to both inputs before they are concatenated into SQL. */
function sanitize(variant: number, s: string): string {
  switch (variant) {
    case 0:
      return s;
    case 1:
      return stripComments(s);
    case 2:
      return stripComments(s).replace(/or/gi, '');
    case 3: {
      let out = stripComments(s).replace(/\|\|/g, '');
      while (/or/i.test(out)) out = out.replace(/or/gi, '');
      return out;
    }
    case 4:
      // Blocks classic comment markers only; case-sensitive keyword strip once
      return s.replace(/--/g, '').replace(/#/g, '').replace(/\bOR\b/g, '');
    case 5:
      // Strips spaces — classic space-bypass with /**/ or tabs still works in many engines;
      // our miniSql treats whitespace loosely enough that 'OR' glued still parses via quotes
      return stripComments(s).replace(/ /g, '');
    case 6:
      // Removes the word admin from input (username must be rebuilt via concatenation tricks)
      return stripComments(s).replace(/admin/gi, '');
    default: {
      // 7: strips quotes… once — doubled quotes / other encodings still hurt in real engines;
      // here we only remove the first quote character pair style naively
      return stripComments(s).replace(/'/g, "'"); // identity-ish; real "filter" is single pass below
    }
  }
}

function sanitizeStrict(variant: number, s: string): string {
  if (variant !== 7) return sanitize(variant, s);
  // Single-pass quote removal (incomplete)
  return stripComments(s).replace(/'/g, '');
}

export const sqli: ChallengeTemplate = {
  id: 'sqli',
  category: 'WEB',
  theory: {
    en: `SQL injection happens when user input is pasted into a query string. A quote ends the string literal early, and everything after it becomes SQL: comments (-- or #) cut off the password check, OR '1'='1' makes the condition always true, and operator tricks bypass keyword filters. Blacklists ("remove OR", "remove --") are always incomplete.

The login query here is:
SELECT id, username, role FROM users WHERE username = '<username>' AND password = '<password>'

Fix: parameterised queries / prepared statements (WHERE username = ? AND password_hash = ?), passwords stored as slow hashes and compared in code, least-privileged database users.`,
    fr: `Une injection SQL survient quand une saisie est collée dans une requête. Une apostrophe termine la chaîne trop tôt et tout ce qui suit devient du SQL : les commentaires (-- ou #) coupent la vérification du mot de passe, OR '1'='1' rend la condition toujours vraie, et des astuces d'opérateurs contournent les filtres de mots-clés. Les listes noires (« retirer OR », « retirer -- ») sont toujours incomplètes.

La requête de connexion ici est :
SELECT id, username, role FROM users WHERE username = '<username>' AND password = '<password>'

Correctif : requêtes paramétrées / préparées (WHERE username = ? AND password_hash = ?), mots de passe stockés en hachage lent et comparés dans le code, utilisateurs de base aux privilèges minimaux.`,
  },
  variants: [
    {
      title: { en: 'SQL injection: logging in without a password', fr: 'Injection SQL : se connecter sans mot de passe' },
      brief: {
        en: 'Log in as admin. You do not know the password — you do not need it.',
        fr: 'Connecte-toi en admin. Tu ne connais pas le mot de passe — inutile.',
      },
      hints: [
        { en: 'Try a single quote in the username and read the error.', fr: "Essaie une apostrophe dans le nom d'utilisateur et lis l'erreur." },
        { en: "Close the string after admin and comment out the rest: admin'--", fr: "Ferme la chaîne après admin et commente la suite : admin'--" },
      ],
      solution: {
        en: "Username admin'-- gives WHERE username = 'admin'-- … : the password check becomes a comment. Fix: prepared statements.",
        fr: "Nom admin'-- donne WHERE username = 'admin'-- … : la vérification du mot de passe devient un commentaire. Correctif : requêtes préparées.",
      },
    },
    {
      title: { en: 'SQL injection: no comments allowed', fr: 'Injection SQL : commentaires interdits' },
      brief: {
        en: 'Comments (--, #, /* */) are now removed. Log in as admin (the first user in the table).',
        fr: 'Les commentaires (--, #, /* */) sont retirés. Connecte-toi en admin (le premier utilisateur de la table).',
      },
      hints: [
        { en: 'Without comments, make the whole WHERE condition true instead.', fr: 'Sans commentaire, rends plutôt toute la condition WHERE vraie.' },
        { en: "AND binds tighter than OR. Password: ' OR '1'='1", fr: "AND est prioritaire sur OR. Mot de passe : ' OR '1'='1" },
      ],
      solution: {
        en: "Password ' OR '1'='1 gives … AND password = '' OR '1'='1' — true for every row; the app logs you in as the first row, admin. Fix: prepared statements.",
        fr: "Mot de passe ' OR '1'='1 donne … AND password = '' OR '1'='1' — vrai pour chaque ligne ; l'app te connecte avec la première, admin. Correctif : requêtes préparées.",
      },
    },
    {
      title: { en: 'SQL injection: the OR filter', fr: 'Injection SQL : le filtre OR' },
      brief: {
        en: 'Comments and the word OR are removed. Log in as admin.',
        fr: 'Les commentaires et le mot OR sont retirés. Connecte-toi en admin.',
      },
      hints: [
        {
          en: 'The filter removes "or" once, case-insensitively. What if removing it creates a new one?',
          fr: 'Le filtre retire « or » une fois, sans tenir compte de la casse. Et si le retirer en recrée un ?',
        },
        { en: "Password: ' OORR '1'='1 — or use MySQL's || operator.", fr: "Mot de passe : ' OORR '1'='1 — ou l'opérateur || de MySQL." },
      ],
      solution: {
        en: "' OORR '1'='1 becomes ' OR '1'='1 after the filter (|| works too). Removing keywords is not a defence. Fix: prepared statements.",
        fr: "' OORR '1'='1 devient ' OR '1'='1 après le filtre (|| marche aussi). Retirer des mots-clés n'est pas une défense. Correctif : requêtes préparées.",
      },
    },
    {
      title: { en: 'SQL injection: exactly one user', fr: 'Injection SQL : exactement un utilisateur' },
      brief: {
        en: "No comments, no OR (even nested), no ||. And the login only succeeds if exactly one row matches. Log in as admin.",
        fr: "Pas de commentaire, pas de OR (même imbriqué), pas de ||. Et la connexion n'aboutit que si une seule ligne correspond. Connecte-toi en admin.",
      },
      hints: [
        {
          en: 'Keep username = admin so only one row can match. Attack the password comparison itself.',
          fr: "Garde username = admin pour qu'une seule ligne corresponde. Attaque la comparaison du mot de passe elle-même.",
        },
        {
          en: "In MySQL a = b = c means (a = b) = c, and '' converts to 0. Password: '=",
          fr: "En MySQL a = b = c signifie (a = b) = c, et '' vaut 0. Mot de passe : '=",
        },
      ],
      solution: {
        en: "Username admin, password '=' gives password = ''='' → (password = '') = '' → 0 = 0 → true, only for admin. Fix: prepared statements; filters cannot enumerate SQL.",
        fr: "Nom admin, mot de passe '=' donne password = ''='' → (password = '') = '' → 0 = 0 → vrai, seulement pour admin. Correctif : requêtes préparées ; un filtre ne peut pas énumérer le SQL.",
      },
    },
    {
      title: {
        en: 'SQL injection: case-sensitive blacklist',
        fr: 'Injection SQL : liste noire sensible à la casse',
      },
      brief: {
        en: 'Only uppercase OR and -- / # are stripped. Log in as admin.',
        fr: 'Seuls OR en majuscules et -- / # sont retirés. Connecte-toi en admin.',
      },
      hints: [
        {
          en: 'Filters that match only one case are incomplete.',
          fr: "Les filtres qui ne matchent qu'une seule casse sont incomplets.",
        },
        {
          en: "Try password: ' or '1'='1",
          fr: "Essaie le mot de passe : ' or '1'='1",
        },
      ],
      solution: {
        en: "Lowercase or slips through. Blacklists must not be the security boundary. Fix: prepared statements.",
        fr: "Le or en minuscules passe. Une liste noire ne doit pas être la frontière de sécurité. Correctif : requêtes préparées.",
      },
    },
    {
      title: {
        en: 'SQL injection: spaces removed',
        fr: 'Injection SQL : espaces supprimés',
      },
      brief: {
        en: 'All spaces are stripped from your input. Still log in as admin.',
        fr: 'Tous les espaces sont retirés de ta saisie. Connecte-toi quand même en admin.',
      },
      hints: [
        {
          en: 'Comments were also stripped. You still need a tautology without spaces.',
          fr: 'Les commentaires sont aussi retirés. Il te faut une tautologie sans espaces.',
        },
        {
          en: "Password like: 'OR'1'='1",
          fr: "Mot de passe du type : 'OR'1'='1",
        },
      ],
      solution: {
        en: "'OR'1'='1 needs no spaces. Removing whitespace is not enough. Fix: prepared statements.",
        fr: "'OR'1'='1 n'a pas besoin d'espaces. Supprimer les blancs ne suffit pas. Correctif : requêtes préparées.",
      },
    },
    {
      title: {
        en: 'SQL injection: the word admin is banned',
        fr: 'Injection SQL : le mot admin est interdit',
      },
      brief: {
        en: 'Any occurrence of "admin" is deleted from your input. Reach the admin role anyway.',
        fr: 'Toute occurrence de « admin » est effacée. Atteins quand même le rôle admin.',
      },
      hints: [
        {
          en: 'If admin is stripped, maybe a tautology returns the first row (admin).',
          fr: 'Si admin est retiré, une tautologie peut renvoyer la première ligne (admin).',
        },
        {
          en: "Username: ' OR '1'='1' --",
          fr: "Nom : ' OR '1'='1' --",
        },
      ],
      solution: {
        en: "A boolean true WHERE matches all rows; the app takes the first (admin). Filtering the string 'admin' does not stop SQLi.",
        fr: "Un WHERE toujours vrai matche toutes les lignes ; l'app prend la première (admin). Filtrer la chaîne 'admin' ne bloque pas la SQLi.",
      },
    },
    {
      title: {
        en: 'SQL injection: quotes stripped (once)',
        fr: 'Injection SQL : apostrophes retirées (une passe)',
      },
      brief: {
        en: 'Single quotes are removed from your input. Log in as admin without a real password.',
        fr: 'Les apostrophes sont retirées de ta saisie. Connecte-toi en admin sans vrai mot de passe.',
      },
      hints: [
        {
          en: 'Without quotes, classic string break is harder — attack with numeric / comparison tricks on password.',
          fr: 'Sans apostrophes, casser la chaîne est plus dur — attaque via des astuces numériques sur le mot de passe.',
        },
        {
          en: "With username admin and a password that makes a boolean chain true after quote stripping, think in numbers: try password 1 OR 1=1 if quotes die — or rely on empty comparisons the engine still accepts.",
          fr: 'Avec username admin, vise une condition toujours vraie même après suppression des quotes (comparaisons numériques si le moteur le permet).',
        },
      ],
      solution: {
        en: 'Incomplete quote stripping still leaves logic bugs; real engines and OR/numeric forms bypass naive filters. Fix: prepared statements only.',
        fr: 'Retirer les quotes une fois laisse des failles ; OR et formes numériques contournent les filtres naïfs. Correctif : requêtes préparées uniquement.',
      },
    },
  ],
  handle(req, ctx) {
    const form = (msg = '') =>
      page(
        'StaffPortal',
        `<div class="card"><h2>Staff login</h2><form method="post" action="login">
<p><input name="username" placeholder="Username" autocomplete="off"></p><p><input name="password" placeholder="Password" autocomplete="off"></p>
<button>Log in</button></form><p class="err">${msg}</p>
<p><small>Demo account: guest / guest (user only — the flag is for <b>admin</b>)</small></p></div>`
      );
    if (req.path === '/' && req.method === 'GET') return { html: form() };
    if (req.path === '/login' && req.method === 'POST') {
      const rawU = String(req.body.username ?? '').slice(0, 200);
      const rawP = String(req.body.password ?? '').slice(0, 200);
      const u = ctx.variant === 7 ? sanitizeStrict(7, rawU) : sanitize(ctx.variant, rawU);
      const p = ctx.variant === 7 ? sanitizeStrict(7, rawP) : sanitize(ctx.variant, rawP);
      const where = `username = '${u}' AND password = '${p}'`;
      const query = `SELECT id, username, role FROM users WHERE ${where}`;
      const debug = `<p><small>Executed query:</small></p><pre>${esc(query)}</pre>`;
      let rows;
      try {
        rows = selectWhere(users(ctx), where);
      } catch (e) {
        if (!(e instanceof SqlError)) throw e;
        return {
          status: 500,
          html: page('StaffPortal', `<div class="card"><p class="err">${esc(e.message)}</p>${debug}<a href="./">Back</a></div>`),
        };
      }
      // variant 3: exactly one row; variant 6: prefer first matching admin after tautology
      const ok = ctx.variant === 3 ? rows.length === 1 : rows.length > 0;
      if (!ok)
        return {
          status: 401,
          html: page('StaffPortal', `<div class="card"><p class="err">Invalid credentials.</p>${debug}<a href="./">Back</a></div>`),
        };
      const user = rows[0];
      const body =
        user.role === 'admin'
          ? flagBox(ctx.flag)
          : `<p class="err">Connecté en tant que <b>${esc(user.username)}</b> (rôle user).</p>
             <p>Le secret / flag n'est visible que pour le compte <b>admin</b>. Réessaie avec une injection SQL (indice dans la quête).</p>
             <p><small>Logged in as regular staff — only <b>admin</b> sees the flag. Use SQL injection.</small></p>`;
      return {
        html: page(
          'StaffPortal',
          `<div class="card"><h2>Welcome, ${esc(user.username)}</h2>${debug}${body}<p><a href="./">Log out</a></p></div>`
        ),
      };
    }
    return { status: 404, html: page('StaffPortal', '<div class="card err">404</div>') };
  },
};
