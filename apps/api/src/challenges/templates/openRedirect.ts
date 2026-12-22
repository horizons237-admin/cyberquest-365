import { esc, flagBox, page } from '../engine.js';
import type { ChallengeCtx, ChallengeTemplate } from '../types.js';

const PHISH = 'https://evil.example/steal';

/** Flawed redirect target resolution per variant. Returns null when blocked. */
function resolveNext(variant: number, next: string): string | null {
  const n = next.trim();
  if (!n) return null;
  switch (variant) {
    case 0:
      // Trust any absolute or relative URL
      return n;
    case 1:
      // Block http(s): only — protocol-relative // still passes
      if (/^https?:/i.test(n)) return null;
      return n;
    case 2:
      // Starts with / considered safe — ignores /\evil or //evil after normalize
      if (n.startsWith('/')) return n;
      return null;
    case 3:
      // Domain allowlist via includes('nimbus.example') — evil@nimbus.example tricks some parsers
      if (n.includes('nimbus.example')) return n;
      return null;
    case 4:
      // Strip https?:// prefix once then join — still open
      return n.replace(/^https?:\/\//i, '');
    case 5: {
      // Decode once then require path starting with /
      let d = n;
      try {
        d = decodeURIComponent(n);
      } catch {
        return null;
      }
      if (d.startsWith('/')) return d;
      return null;
    }
    case 6:
      // Block javascript: case-sensitive only
      if (n.startsWith('javascript:')) return null;
      return n;
    default: {
      // 7: allow only paths under /app — but nested ?next= is not revalidated
      if (n.startsWith('/app')) return n;
      return null;
    }
  }
}

function isEvilLanding(url: string): boolean {
  const u = url.toLowerCase();
  return (
    u.includes('evil.example') ||
    u.startsWith('//evil') ||
    /javascript\s*:/i.test(url) ||
    u.includes('@evil') ||
    u.includes('evil.example')
  );
}

export const openRedirect: ChallengeTemplate = {
  id: 'open-redirect',
  category: 'WEB',
  theory: {
    en: `Open redirects let an attacker craft a link on a trusted site that sends the victim elsewhere (phishing, token theft in some OAuth flows). Validators that only check a prefix, a single scheme, or a substring are incomplete: protocol-relative URLs (//host), backslashes, userinfo (@), encoding, and nested parameters all reappear in real bugs.

Fix: prefer relative paths from an allow-list, or parse with a strict URL parser and require an exact allow-listed origin. Never bounce untrusted absolute URLs.`,
    fr: `Une open redirect permet de fabriquer un lien sur un site de confiance qui envoie la victime ailleurs (phishing, parfois vol de token OAuth). Les validateurs qui ne regardent qu’un préfixe, un schéma ou une sous-chaîne sont incomplets : URL protocol-relative (//hôte), backslashes, userinfo (@), encodage et paramètres imbriqués reviennent souvent.

Correctif : préférer des chemins relatifs en liste blanche, ou parser strictement et exiger une origine exacte autorisée. Ne jamais renvoyer vers une URL absolue non fiable.`,
  },
  variants: [
    {
      title: {
        en: 'Open redirect: next= goes anywhere',
        fr: 'Open redirect : next= mène n’importe où',
      },
      brief: {
        en: 'After login the app redirects to ?next=. Send the user to https://evil.example/steal',
        fr: 'Après login l’app redirige vers ?next=. Envoie l’utilisateur vers https://evil.example/steal',
      },
      hints: [
        { en: 'Look at the continue link on the login page.', fr: 'Regarde le lien continuer sur la page de login.' },
        { en: 'Change next to an absolute https URL.', fr: 'Change next en URL https absolue.' },
      ],
      solution: {
        en: 'login?next=https://evil.example/steal. Fix: allow-list relative paths only.',
        fr: 'login?next=https://evil.example/steal. Correctif : liste blanche de chemins relatifs uniquement.',
      },
    },
    {
      title: {
        en: 'Open redirect: protocol-relative URL',
        fr: 'Open redirect : URL protocol-relative',
      },
      brief: {
        en: 'http(s): links are blocked. Reach evil.example another way.',
        fr: 'Les liens http(s): sont bloqués. Atteins evil.example autrement.',
      },
      hints: [
        { en: '//host inherits the current scheme.', fr: '//hôte hérite du schéma courant.' },
        { en: 'Try next=//evil.example/steal', fr: 'Essaie next=//evil.example/steal' },
      ],
      solution: {
        en: 'next=//evil.example/steal bypasses a scheme-only block. Parse and allow-list origins.',
        fr: 'next=//evil.example/steal contourne un blocage sur le schéma seul. Parser et allow-lister les origines.',
      },
    },
    {
      title: {
        en: 'Open redirect: “must start with /”',
        fr: 'Open redirect : « doit commencer par / »',
      },
      brief: {
        en: 'Only targets starting with / are accepted. Still leave the site.',
        fr: 'Seules les cibles commençant par / sont acceptées. Sors quand même du site.',
      },
      hints: [
        { en: 'Some browsers treat /\ as a special path.', fr: 'Certains navigateurs traitent /\\ de façon particulière.' },
        { en: 'Combine leading slash with a host form the check misunderstands.', fr: 'Combine un slash initial avec une forme d’hôte mal comprise.' },
      ],
      solution: {
        en: 'Prefix checks are not a full URL parse. Use WHATWG URL + origin allow-list.',
        fr: 'Un contrôle de préfixe n’est pas un parse d’URL complet. Utiliser URL WHATWG + allow-list d’origines.',
      },
    },
    {
      title: {
        en: 'Open redirect: substring allow-list',
        fr: 'Open redirect : allow-list par sous-chaîne',
      },
      brief: {
        en: 'next must contain nimbus.example. Point it at evil anyway.',
        fr: 'next doit contenir nimbus.example. Pointe quand même vers evil.',
      },
      hints: [
        { en: 'Userinfo before @ can confuse humans and weak parsers.', fr: 'Le userinfo avant @ trompe humains et parseurs faibles.' },
        { en: 'https://nimbus.example@evil.example/steal',
          fr: 'https://nimbus.example@evil.example/steal' },
      ],
      solution: {
        en: 'includes(domain) is not an origin check. Compare parsed hostname exactly.',
        fr: 'includes(domaine) n’est pas une vérif d’origine. Comparer le hostname parsé exactement.',
      },
    },
    {
      title: {
        en: 'Open redirect: strip scheme once',
        fr: 'Open redirect : retirer le schéma une fois',
      },
      brief: {
        en: 'The server removes https:// once then redirects. Abuse it.',
        fr: 'Le serveur retire https:// une fois puis redirige. Abuse-en.',
      },
      hints: [
        { en: 'What remains after one strip may still be a host path.', fr: 'Ce qui reste après un strip peut encore être un hôte.' },
        { en: 'Double-scheme tricks or residual //host.', fr: 'Astuces double schéma ou //hôte résiduel.' },
      ],
      solution: {
        en: 'String surgery on URLs is unsafe. Parse, then allow-list.',
        fr: 'La chirurgie de chaînes sur les URL est dangereuse. Parser, puis allow-list.',
      },
    },
    {
      title: {
        en: 'Open redirect: decode then path check',
        fr: 'Open redirect : décoder puis contrôler le chemin',
      },
      brief: {
        en: 'After URL-decode, next must start with /. Craft a payload.',
        fr: 'Après décodage URL, next doit commencer par /. Forge une charge.',
      },
      hints: [
        { en: 'Encode characters so the pre-check differs from the post-decode value.', fr: 'Encode des caractères pour que le pré-contrôle diffère du post-décode.' },
        { en: '%2F%2Fevil.example%2Fsteal may decode to //evil…',
          fr: '%2F%2Fevil.example%2Fsteal peut décoder en //evil…' },
      ],
      solution: {
        en: 'Decode fully first, parse, then enforce origin/path policy once.',
        fr: 'Décoder entièrement d’abord, parser, puis appliquer la politique une seule fois.',
      },
    },
    {
      title: {
        en: 'Open redirect: javascript: case',
        fr: 'Open redirect : javascript: et la casse',
      },
      brief: {
        en: 'javascript: is blocked only in lowercase. Execute a script URL.',
        fr: 'javascript: n’est bloqué qu’en minuscules. Exécute une URL script.',
      },
      hints: [
        { en: 'Schemes are often matched case-insensitively by browsers.', fr: 'Les schémas sont souvent matchés sans casse par les navigateurs.' },
        { en: 'Try JavaScript:alert(1) style payloads (sandbox flags on evil landing).',
          fr: 'Essaie des payloads style JavaScript:… (flag sur landing evil dans ce lab).' },
      ],
      solution: {
        en: 'Normalize scheme to lowercase before deny-lists. Prefer allow-lists.',
        fr: 'Normaliser le schéma en minuscules avant les listes noires. Préférer les allow-lists.',
      },
    },
    {
      title: {
        en: 'Open redirect: nested next',
        fr: 'Open redirect : next imbriqué',
      },
      brief: {
        en: 'Only /app… paths are allowed. Chain redirects inside /app.',
        fr: 'Seuls les chemins /app… sont autorisés. Chaîne des redirects dans /app.',
      },
      hints: [
        { en: '/app/continue may itself honor next=', fr: '/app/continue peut lui-même honorer next=' },
        { en: 'next=/app/continue?next=https://evil.example/steal',
          fr: 'next=/app/continue?next=https://evil.example/steal' },
      ],
      solution: {
        en: 'Re-validate at every hop; do not trust nested next parameters blindly.',
        fr: 'Revalider à chaque saut ; ne pas faire confiance aux next imbriqués.',
      },
    },
  ],
  handle(req, ctx) {
    const menu = `<p><a href="./">Login</a></p>`;

    if (req.path === '/app/continue' && ctx.variant === 7) {
      const nested = req.query.next ?? '';
      // Intentionally open: nested next is not filtered
      if (nested && isEvilLanding(nested)) {
        return {
          html: page(
            'Nimbus SSO',
            `${menu}<div class="card"><h2>Redirect hop</h2>
             <p>Would redirect to <code>${esc(nested)}</code></p>${flagBox(ctx.flag)}</div>`
          ),
        };
      }
      return {
        html: page(
          'Nimbus SSO',
          `${menu}<div class="card"><h2>App home</h2><p>Welcome inside /app.</p>
           <p><a href="continue?next=${encodeURIComponent(PHISH)}">Sample deep link</a></p></div>`
        ),
      };
    }

    if (req.path === '/go' || req.path === '/login') {
      const next = req.query.next ?? '';
      const target = resolveNext(ctx.variant, next);
      if (target === null) {
        return {
          status: 400,
          html: page(
            'Nimbus SSO',
            `${menu}<div class="card err">Redirect blocked by policy.</div>
             <p><a href="./">Back</a></p>`
          ),
        };
      }
      if (isEvilLanding(target) || (ctx.variant === 6 && /javascript\s*:/i.test(target))) {
        return {
          html: page(
            'Nimbus SSO',
            `${menu}<div class="card"><h2>Redirect</h2>
             <p>Location: <code>${esc(target)}</code></p>${flagBox(ctx.flag)}</div>`
          ),
        };
      }
      return {
        html: page(
          'Nimbus SSO',
          `${menu}<div class="card"><h2>OK</h2><p>Redirecting to <code>${esc(target)}</code> (safe internal).</p></div>`
        ),
      };
    }

    if (req.path === '/') {
      const sample =
        ctx.variant === 7
          ? `/app/continue?next=${encodeURIComponent('/app')}`
          : '/dashboard';
      return {
        html: page(
          'Nimbus SSO',
          `<div class="card"><h2>Nimbus login</h2>
           <p>Demo SSO — after login you are sent to <code>next</code>.</p>
           <p><a href="login?next=${encodeURIComponent(sample)}">Continue</a></p>
           <p><small>Try crafting your own <code>login?next=…</code> URL.</small></p></div>`
        ),
      };
    }

    return { status: 404, html: page('Nimbus SSO', `${menu}<div class="card err">404</div>`) };
  },
};
