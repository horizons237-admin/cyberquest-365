import { esc, flagBox, page } from '../engine.js';
import type { ChallengeTemplate } from '../types.js';

/** Recon: secrets left in places the UI never shows. */
export const recon: ChallengeTemplate = {
  id: 'recon',
  category: 'WEB',
  theory: {
    en: `Before attacking anything, look at what the application already gives away. The browser receives much more than what is rendered: HTML comments, response headers, and files meant for robots (robots.txt, sitemap.xml) often reveal hidden paths, debug data or secrets.

Tools: "View page source" (Ctrl+U), the Network tab of the developer tools (F12) to read response headers, and simply requesting well-known files.

Fix: never ship secrets to the client, strip debug output in production, and remember that robots.txt is public — it is a list of interesting places, not a protection.`,
    fr: `Avant d'attaquer quoi que ce soit, regarde ce que l'application révèle déjà. Le navigateur reçoit bien plus que ce qui est affiché : commentaires HTML, en-têtes de réponse, fichiers destinés aux robots (robots.txt, sitemap.xml) qui dévoilent souvent des chemins cachés, des données de debug ou des secrets.

Outils : « Afficher le code source » (Ctrl+U), l'onglet Réseau des outils de développement (F12) pour lire les en-têtes, et la simple requête de fichiers bien connus.

Correctif : ne jamais envoyer de secret au client, retirer le debug en production, et se rappeler que robots.txt est public — c'est une liste d'endroits intéressants, pas une protection.`,
  },
  variants: [
    {
      title: { en: 'Recon: what the page source says', fr: 'Reconnaissance : ce que dit le code source' },
      brief: {
        en: 'The developers of this landing page left something behind. Find the flag without guessing any URL.',
        fr: "Les développeurs de cette page ont oublié quelque chose. Trouve le flag sans deviner d'URL.",
      },
      hints: [
        { en: 'What the browser renders is not everything it received.', fr: "Ce que le navigateur affiche n'est pas tout ce qu'il a reçu." },
        {
          en: 'Open the sandbox in a new tab and view the page source (Ctrl+U). Look for HTML comments.',
          fr: 'Ouvre le sandbox dans un nouvel onglet et affiche le code source (Ctrl+U). Cherche les commentaires HTML.',
        },
      ],
      solution: {
        en: 'The flag is in an HTML comment (<!-- TODO ... -->) in the page source. Fix: remove comments and debug notes from production builds (minifiers can strip them).',
        fr: 'Le flag est dans un commentaire HTML (<!-- TODO ... -->) du code source. Correctif : retirer commentaires et notes de debug des builds de production (les minifieurs le font).',
      },
    },
    {
      title: { en: 'Recon: talking headers', fr: 'Reconnaissance : des en-têtes bavards' },
      brief: {
        en: 'The status page looks harmless. The server, however, says more than the page does.',
        fr: 'La page de statut semble anodine. Le serveur, lui, en dit plus que la page.',
      },
      hints: [
        { en: 'HTTP responses have headers you never see on screen.', fr: "Les réponses HTTP ont des en-têtes invisibles à l'écran." },
        {
          en: 'Open devtools (F12) → Network, click the "status" request and read the response headers.',
          fr: 'Ouvre les devtools (F12) → Réseau, clique sur la requête « status » et lis les en-têtes de réponse.',
        },
      ],
      solution: {
        en: 'The /status response carries a custom header X-Debug-Token containing the flag. Fix: never put secrets or debug data in headers; review headers added by frameworks and proxies.',
        fr: 'La réponse /status contient un en-tête X-Debug-Token avec le flag. Correctif : jamais de secret ni de debug dans les en-têtes ; auditer ceux ajoutés par frameworks et proxies.',
      },
    },
    {
      title: { en: 'Recon: robots.txt is not a lock', fr: "Reconnaissance : robots.txt n'est pas un cadenas" },
      brief: {
        en: 'The company asked search engines not to index a few directories. Ask the site where they are.',
        fr: "L'entreprise a demandé aux moteurs de recherche de ne pas indexer certains dossiers. Demande au site lesquels.",
      },
      hints: [
        { en: 'Crawlers read a well-known text file at the root of every site.', fr: 'Les robots lisent un fichier texte bien connu à la racine de chaque site.' },
        {
          en: 'Request robots.txt (relative to the sandbox root) and visit the disallowed path.',
          fr: 'Demande robots.txt (à la racine du sandbox) et visite le chemin interdit.',
        },
      ],
      solution: {
        en: 'robots.txt lists "Disallow: /backup-<id>". That page is not protected and shows the flag. Fix: protect sensitive pages with authentication; robots.txt only advertises them.',
        fr: 'robots.txt liste « Disallow: /backup-<id> ». Cette page n\'est pas protégée et affiche le flag. Correctif : protéger les pages sensibles par authentification ; robots.txt ne fait que les annoncer.',
      },
    },
    {
      title: { en: 'Recon: the forgotten sitemap', fr: 'Reconnaissance : le sitemap oublié' },
      brief: {
        en: 'Every page is linked from the menu — or is it? Find the page nobody links to.',
        fr: 'Toutes les pages sont dans le menu — vraiment ? Trouve la page que personne ne lie.',
      },
      hints: [
        { en: 'Search engines also get a full list of pages, in XML.', fr: 'Les moteurs de recherche reçoivent aussi une liste complète des pages, en XML.' },
        { en: 'Request sitemap.xml and compare it with the menu.', fr: 'Demande sitemap.xml et compare avec le menu.' },
      ],
      solution: {
        en: 'sitemap.xml lists an unlinked page /internal-<id> which displays the flag. Fix: generate sitemaps from public routes only and require auth for internal pages.',
        fr: 'sitemap.xml liste une page non liée /internal-<id> qui affiche le flag. Correctif : générer les sitemaps depuis les routes publiques uniquement et protéger les pages internes.',
      },
    },
    {
      title: { en: 'Recon: exposed .git/config', fr: 'Reconnaissance : .git/config exposé' },
      brief: {
        en: 'A deployment left version-control metadata reachable. Extract the hidden path to the flag.',
        fr: 'Un déploiement a laissé des métadonnées de versionning accessibles. Extrais le chemin caché vers le flag.',
      },
      hints: [
        { en: 'Try requesting .git/config under the sandbox root.', fr: 'Essaie de demander .git/config à la racine du sandbox.' },
        { en: 'Look for a custom note or url path in the file.', fr: 'Cherche une note ou un chemin personnalisé dans le fichier.' },
      ],
      solution: {
        en: '.git/config (or a note inside it) points to /secret-<id>. Never expose .git in production.',
        fr: '.git/config (ou une note dedans) pointe vers /secret-<id>. Ne jamais exposer .git en production.',
      },
    },
    {
      title: { en: 'Recon: meta generator leak', fr: 'Reconnaissance : fuite meta generator' },
      brief: {
        en: 'The HTML head advertises more than the design system. Read the meta tags.',
        fr: 'Le head HTML en dit plus que le design system. Lis les balises meta.',
      },
      hints: [
        { en: 'View source and inspect <meta> tags.', fr: 'Affiche le source et inspecte les balises <meta>.' },
        { en: 'A generator or debug meta may hold the flag.', fr: 'Une meta generator ou debug peut contenir le flag.' },
      ],
      solution: {
        en: 'meta name="x-debug-flag" content contains the flag. Strip debug metas from production HTML.',
        fr: 'meta name="x-debug-flag" content contient le flag. Retirer les metas de debug en production.',
      },
    },
    {
      title: { en: 'Recon: JavaScript source map', fr: 'Reconnaissance : source map JavaScript' },
      brief: {
        en: 'A minified script references a .map file. Follow it to an internal path.',
        fr: 'Un script minifié référence un fichier .map. Suis-le jusqu’à un chemin interne.',
      },
      hints: [
        { en: 'Look for //# sourceMappingURL= in the page scripts.', fr: 'Cherche //# sourceMappingURL= dans les scripts de la page.' },
        { en: 'Open the .map (or the path it reveals) under the sandbox.', fr: 'Ouvre le .map (ou le chemin qu’il révèle) dans le sandbox.',
        },
      ],
      solution: {
        en: 'The map lists sourcesContent or a file path leading to /devtools-<id>. Disable source maps in production builds.',
        fr: 'La map liste sourcesContent ou un chemin vers /devtools-<id>. Désactiver les source maps en production.',
      },
    },
    {
      title: { en: 'Recon: backup file next to the app', fr: 'Reconnaissance : fichier backup à côté de l’app' },
      brief: {
        en: 'Operators left a compressed backup name in a public note. Download it.',
        fr: 'Les ops ont laissé un nom de backup compressé dans une note publique. Télécharge-le.',
      },
      hints: [
        { en: 'Check /about for operational notes.', fr: 'Regarde /about pour les notes d’exploitation.' },
        { en: 'Request the .bak path mentioned there.', fr: 'Demande le chemin .bak mentionné.',
        },
      ],
      solution: {
        en: '/about mentions site-<id>.bak which serves the flag. Do not store backups under the web root.',
        fr: '/about mentionne site-<id>.bak qui sert le flag. Ne pas stocker de backups sous la racine web.',
      },
    },
  ],
  handle(req, ctx) {
    const hidden = ctx.token('recon-path', 8);
    const menu = `<p><a href="./">Home</a> · <a href="status">Status</a> · <a href="about">About</a></p>`;
    switch (req.path) {
      case '/': {
        const comment =
          ctx.variant === 0
            ? `\n<!-- TODO before launch: remove debug flag ${esc(ctx.flag)} -->\n`
            : '<!-- nothing interesting in this comment -->';
        const meta =
          ctx.variant === 5
            ? `<meta name="x-debug-flag" content="${esc(ctx.flag)}">`
            : '<meta name="generator" content="NimbusOS">';
        const mapHook =
          ctx.variant === 6
            ? `<script>/* app */\n//# sourceMappingURL=app.${hidden}.js.map</script>`
            : '';
        return {
          html: page(
            'Nimbus Corp',
            `${meta}${menu}<div class="card"><h1>Welcome to Nimbus Corp</h1><p>We build clouds. Nothing to see here.</p></div>${comment}${mapHook}`
          ),
        };
      }
      case '/status':
        return {
          headers: (ctx.variant === 1
            ? { 'X-Debug-Token': ctx.flag }
            : { 'X-Powered-By': 'NimbusOS' }) as Record<string, string>,
          html: page('Nimbus Corp', `${menu}<div class="card"><h2>Status</h2><p class="ok">All systems operational.</p></div>`),
        };
      case '/about': {
        const note =
          ctx.variant === 7
            ? `<p><small>Ops: last full export site-${hidden}.bak</small></p>`
            : '<p>Founded in 2027.</p>';
        return { html: page('Nimbus Corp', `${menu}<div class="card"><h2>About</h2>${note}</div>`) };
      }
      case '/robots.txt':
        return {
          text: `User-agent: *\n${ctx.variant === 2 ? `Disallow: /backup-${hidden}\n` : 'Disallow:\n'}`,
        };
      case '/sitemap.xml':
        return {
          headers: { 'Content-Type': 'application/xml; charset=utf-8' },
          text: `<?xml version="1.0"?>\n<urlset><url><loc>./</loc></url><url><loc>./status</loc></url><url><loc>./about</loc></url>${
            ctx.variant === 3 ? `<url><loc>./internal-${hidden}</loc></url>` : ''
          }</urlset>`,
        };
      case '/.git/config':
        if (ctx.variant === 4) {
          return {
            text: `[core]\n\trepositoryformatversion = 0\n[cq365]\n\thidden = /secret-${hidden}\n`,
          };
        }
        return { status: 404, text: 'not found' };
      default:
        if (ctx.variant === 6 && req.path === `/app.${hidden}.js.map`) {
          return {
            headers: { 'Content-Type': 'application/json' },
            text: JSON.stringify({
              version: 3,
              sources: [`devtools-${hidden}.ts`],
              sourcesContent: [`// internal path /devtools-${hidden}\n`],
            }),
          };
        }
        if (
          (ctx.variant === 2 && req.path === `/backup-${hidden}`) ||
          (ctx.variant === 3 && req.path === `/internal-${hidden}`) ||
          (ctx.variant === 4 && req.path === `/secret-${hidden}`) ||
          (ctx.variant === 6 && req.path === `/devtools-${hidden}`) ||
          (ctx.variant === 7 && req.path === `/site-${hidden}.bak`)
        ) {
          return { html: page('Nimbus Corp', `<div class="card"><h2>Internal</h2>${flagBox(ctx.flag)}</div>`) };
        }
        return { status: 404, html: page('Nimbus Corp', `${menu}<div class="card err">404 — not found</div>`) };
    }
  },
};
