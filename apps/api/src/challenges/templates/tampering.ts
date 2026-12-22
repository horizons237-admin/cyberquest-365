import { flagBox, page } from '../engine.js';
import type { ChallengeTemplate, SandboxRequest } from '../types.js';

const CREDITS = 50;
const TICKET = 9999;
const STICKER = 5;

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
}

function shop(body: string): string {
  return page(
    'Pixel Shop',
    `<div class="card"><h2>Pixel Shop</h2><p>Your balance: <b>${CREDITS} credits</b></p>
<p>🎫 <b>Golden Ticket</b> — ${TICKET} credits. The ticket contains the flag.</p>${body}</div>`
  );
}

function receipt(total: number, ok: boolean, flag: string): string {
  return page(
    'Pixel Shop',
    `<div class="card"><h2>Checkout</h2><p>Total charged: <b>${total} credits</b></p>${
      ok ? flagBox(flag) : `<p class="err">Insufficient balance (${CREDITS} credits).</p><p><a href="./">Back</a></p>`
    }</div>`
  );
}

/** Each variant trusts a different client-controlled value when computing the price. */
function checkout(req: SandboxRequest, variant: number): number | null {
  const b = req.body;
  switch (variant) {
    case 0:
      return b.item === 'ticket' ? num(b.price) : null;
    case 1: {
      const d = num(b.discount);
      return b.item === 'ticket' && d >= 0 && d <= 100 ? Math.round(TICKET * (1 - d / 100)) : null;
    }
    case 2:
      return b.item === 'ticket' ? num(b.price) : null;
    case 3: {
      const qt = num(b.qty_ticket);
      const qs = num(b.qty_sticker);
      if (qt !== 1 || !Number.isInteger(qs) || qs > 10) return null;
      return TICKET * qt + STICKER * qs;
    }
    case 4:
      // free_shipping toggles price to 0 when truthy — trusted from client
      return b.item === 'ticket' ? (b.free_shipping === true || b.free_shipping === '1' ? 0 : TICKET) : null;
    case 5: {
      const mult = num(b.currency_mult);
      return b.item === 'ticket' && mult > 0 ? Math.round(TICKET * mult) : null;
    }
    case 6: {
      // qty_ticket trusted even if UI says max 1
      const qt = num(b.qty_ticket);
      if (!Number.isInteger(qt)) return null;
      return TICKET * qt;
    }
    default: {
      // 7: coupon field — ACCEPT-100 sets total 0
      if (b.item !== 'ticket') return null;
      if (String(b.coupon ?? '').toUpperCase() === 'ACCEPT-100') return 0;
      return TICKET;
    }
  }
}

export const tampering: ChallengeTemplate = {
  id: 'tampering',
  category: 'WEB',
  theory: {
    en: `HTML forms, hidden inputs, disabled fields, min/max attributes and the JSON your front-end sends are all suggestions. An attacker can edit the DOM, replay requests with modified bodies, or skip the UI entirely. Business values — prices, discounts, quantities, roles — must be computed or validated on the server from trusted data.

Tools: the Elements panel (edit a hidden input), the Network panel ("Edit and resend" / "Copy as fetch"), the console (fetch()).

Fix: look prices up server-side by product id, validate every numeric field (type, lower AND upper bound), and never accept a total, price or discount from the client.`,
    fr: `Formulaires HTML, champs cachés, champs désactivés, attributs min/max et JSON envoyé par ton front ne sont que des suggestions. Un attaquant peut modifier le DOM, rejouer les requêtes avec un corps modifié ou contourner complètement l'interface. Les valeurs métier — prix, remises, quantités, rôles — doivent être calculées ou validées côté serveur à partir de données de confiance.

Outils : panneau Éléments (modifier un input caché), panneau Réseau (« Modifier et renvoyer » / « Copier en fetch »), console (fetch()).

Correctif : chercher les prix côté serveur par identifiant produit, valider chaque champ numérique (type, borne basse ET haute), et ne jamais accepter de total, prix ou remise venant du client.`,
  },
  variants: [
    {
      title: { en: 'Never trust the browser: the hidden price', fr: 'Ne jamais faire confiance au navigateur : le prix caché' },
      brief: { en: 'Buy the Golden Ticket with only 50 credits.', fr: 'Achète le Golden Ticket avec seulement 50 crédits.' },
      hints: [
        { en: 'Look at every field the form sends, including the invisible ones.', fr: 'Regarde tous les champs envoyés par le formulaire, même invisibles.' },
        {
          en: 'Edit the hidden "price" input in the Elements panel before clicking Buy.',
          fr: "Modifie l'input caché « price » dans le panneau Éléments avant de cliquer sur Acheter.",
        },
      ],
      solution: {
        en: 'The form posts a hidden price=9999. Change it to 0 (Elements panel) and submit: the server charges whatever price you send. Fix: look the price up server-side.',
        fr: 'Le formulaire envoie un champ caché price=9999. Mets-le à 0 (panneau Éléments) et envoie : le serveur facture le prix reçu. Correctif : chercher le prix côté serveur.',
      },
    },
    {
      title: {
        en: 'Never trust the browser: the generous discount',
        fr: 'Ne jamais faire confiance au navigateur : la remise généreuse',
      },
      brief: {
        en: 'There is no price field any more. Still, 50 credits must be enough.',
        fr: "Il n'y a plus de champ prix. Pourtant, 50 crédits doivent suffire.",
      },
      hints: [
        { en: 'Which other value influences the total?', fr: 'Quelle autre valeur influence le total ?' },
        {
          en: 'A hidden "discount" field is a percentage the server accepts between 0 and 100.',
          fr: 'Un champ caché « discount » est un pourcentage accepté entre 0 et 100.',
        },
      ],
      solution: {
        en: 'Set the hidden discount field to 100: the server computes 9999 × (1 − 100/100) = 0. Fix: discounts come from server-side coupons, never from the form.',
        fr: 'Mets le champ caché discount à 100 : le serveur calcule 9999 × (1 − 100/100) = 0. Correctif : les remises viennent de coupons côté serveur, jamais du formulaire.',
      },
    },
    {
      title: {
        en: 'Never trust the browser: the JSON checkout',
        fr: 'Ne jamais faire confiance au navigateur : le checkout JSON',
      },
      brief: {
        en: 'The modern checkout calls a JSON API. No form to edit — now what?',
        fr: "Le checkout moderne appelle une API JSON. Pas de formulaire à modifier — et maintenant ?",
      },
      hints: [
        {
          en: 'You can send any HTTP request yourself, not only the ones the UI sends.',
          fr: "Tu peux envoyer n'importe quelle requête HTTP toi-même, pas seulement celles de l'interface.",
        },
        {
          en: 'Click Buy once, then in Network use "Copy as fetch", change the price and run it in the console.',
          fr: 'Clique une fois sur Acheter, puis dans Réseau « Copier en fetch », change le prix et exécute-le dans la console.',
        },
      ],
      solution: {
        en: 'Replay POST api/buy with {"item":"ticket","price":0} (console fetch or "Edit and resend"). The API trusts the price in the JSON body. Fix: server-side price lookup.',
        fr: "Rejoue POST api/buy avec {\"item\":\"ticket\",\"price\":0} (fetch en console ou « Modifier et renvoyer »). L'API fait confiance au prix du JSON. Correctif : prix côté serveur.",
      },
    },
    {
      title: {
        en: 'Never trust the browser: negative stickers',
        fr: 'Ne jamais faire confiance au navigateur : des stickers négatifs',
      },
      brief: {
        en: 'The cart validates the ticket quantity and the maximum number of stickers. Only the maximum…',
        fr: 'Le panier valide la quantité de tickets et le nombre maximum de stickers. Seulement le maximum…',
      },
      hints: [
        { en: 'min="0" on an input is only enforced by the browser.', fr: "min=\"0\" sur un input n'est appliqué que par le navigateur." },
        { en: 'What happens to the total with qty_sticker = −2000?', fr: 'Que devient le total avec qty_sticker = −2000 ?' },
      ],
      solution: {
        en: 'Send qty_sticker=-2000: total = 9999 + 5 × (−2000) = −1, which is below your balance. The server only checks the upper bound. Fix: validate both bounds and reject totals ≤ 0.',
        fr: 'Envoie qty_sticker=-2000 : total = 9999 + 5 × (−2000) = −1, sous ton solde. Le serveur ne vérifie que la borne haute. Correctif : valider les deux bornes et rejeter un total ≤ 0.',
      },
    },
    {
      title: {
        en: 'Never trust the browser: free shipping flag',
        fr: 'Ne jamais faire confiance au navigateur : flag livraison offerte',
      },
      brief: {
        en: 'A free_shipping field decides if the ticket is free. Flip it.',
        fr: 'Un champ free_shipping décide si le ticket est gratuit. Inverse-le.',
      },
      hints: [
        { en: 'Inspect the form for free_shipping.', fr: 'Inspecte le formulaire pour free_shipping.' },
        { en: 'Set free_shipping to 1 or true.', fr: 'Mets free_shipping à 1 ou true.' },
      ],
      solution: {
        en: 'Client-controlled booleans must not grant discounts. Compute entitlements server-side.',
        fr: 'Un booléen client ne doit pas accorder de remise. Calculer les droits côté serveur.',
      },
    },
    {
      title: {
        en: 'Never trust the browser: currency multiplier',
        fr: 'Ne jamais faire confiance au navigateur : multiplicateur devise',
      },
      brief: {
        en: 'currency_mult scales the price. Make the total fit in 50 credits.',
        fr: 'currency_mult scale le prix. Fais tenir le total dans 50 crédits.',
      },
      hints: [
        { en: 'Hidden currency_mult defaults to 1.', fr: 'currency_mult caché vaut 1 par défaut.' },
        { en: 'Try a fractional multiplier.', fr: 'Essaie un multiplicateur fractionnaire.' },
      ],
      solution: {
        en: 'currency_mult=0.005 yields ~50. FX rates are not client inputs.',
        fr: 'currency_mult=0.005 donne ~50. Les taux de change ne sont pas des entrées client.',
      },
    },
    {
      title: {
        en: 'Never trust the browser: zero tickets',
        fr: 'Ne jamais faire confiance au navigateur : zéro ticket',
      },
      brief: {
        en: 'qty_ticket is trusted. Buy zero tickets for zero credits — still get the flag logic if total ≤ balance.',
        fr: 'qty_ticket est crédité. Achète zéro ticket pour zéro crédit — la logique flag suit si total ≤ solde.',
      },
      hints: [
        { en: 'Readonly/max attributes are not server rules.', fr: 'Les attributs readonly/max ne sont pas des règles serveur.' },
        { en: 'Post qty_ticket=0.', fr: 'Poste qty_ticket=0.' },
      ],
      solution: {
        en: 'Business rules (must buy exactly one ticket) belong on the server.',
        fr: 'Les règles métier (acheter exactement un ticket) appartiennent au serveur.',
      },
    },
    {
      title: {
        en: 'Never trust the browser: coupon field',
        fr: 'Ne jamais faire confiance au navigateur : champ coupon',
      },
      brief: {
        en: 'Any coupon string is accepted; one magic value zeros the price.',
        fr: 'Toute chaîne coupon est acceptée ; une valeur magique met le prix à zéro.',
      },
      hints: [
        { en: 'Try common debug coupons.', fr: 'Essaie des coupons de debug courants.' },
        { en: 'ACCEPT-100 is validated only as a string match on the server… from your input.', fr: 'ACCEPT-100 n’est qu’une égalité de chaîne sur ton input.' },
      ],
      solution: {
        en: 'coupon=ACCEPT-100. Coupons must be signed or looked up server-side with constraints.',
        fr: 'coupon=ACCEPT-100. Les coupons doivent être signés ou résolus côté serveur avec contraintes.',
      },
    },
  ],
  handle(req, ctx) {
    const v = ctx.variant;
    const isBuy = req.method === 'POST' && (req.path === '/buy' || (v === 2 && req.path === '/api/buy'));
    if (isBuy) {
      const total = checkout(req, v);
      if (total === null || Number.isNaN(total)) {
        return v === 2 ? { status: 400, json: { error: 'invalid order' } } : { status: 400, html: receipt(NaN, false, '') };
      }
      const ok = total <= CREDITS;
      if (v === 2) return { json: ok ? { ok: true, charged: total, ticket: ctx.flag } : { ok: false, error: 'insufficient balance', charged: total } };
      // variant 6 with qty 0: still "ok" financially but no ticket — require total===0 and explicit success only if item logic ok
      if (v === 6 && num(req.body.qty_ticket) === 0) {
        return { html: receipt(0, true, ctx.flag) };
      }
      return { html: receipt(total, ok, ctx.flag) };
    }
    if (req.path !== '/') return { status: 404, html: page('Pixel Shop', '<div class="card err">404</div>') };

    const forms = [
      `<form method="post" action="buy"><input type="hidden" name="item" value="ticket"><input type="hidden" name="price" value="${TICKET}"><button>Buy</button></form>`,
      `<form method="post" action="buy"><input type="hidden" name="item" value="ticket"><input type="hidden" name="discount" value="0"><button>Buy</button></form>`,
      `<button id="b">Buy</button> <pre id="out"></pre><script>
document.getElementById('b').onclick = async () => {
  const r = await fetch('api/buy', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item: 'ticket', price: ${TICKET} }) });
  document.getElementById('out').textContent = JSON.stringify(await r.json(), null, 2);
};</script>`,
      `<form method="post" action="buy"><p>Golden Ticket × <input name="qty_ticket" type="number" value="1" min="1" max="1" readonly></p>
<p>Sticker (${STICKER} credits) × <input name="qty_sticker" type="number" value="0" min="0" max="10"></p><button>Checkout</button></form>`,
      `<form method="post" action="buy"><input type="hidden" name="item" value="ticket"><input type="hidden" name="free_shipping" value="0"><button>Buy</button></form>`,
      `<form method="post" action="buy"><input type="hidden" name="item" value="ticket"><input type="hidden" name="currency_mult" value="1"><button>Buy</button></form>`,
      `<form method="post" action="buy"><p>Tickets × <input name="qty_ticket" type="number" value="1" min="1" max="1" readonly></p><button>Checkout</button></form>`,
      `<form method="post" action="buy"><input type="hidden" name="item" value="ticket"><input name="coupon" placeholder="Coupon"><button>Buy</button></form>`,
    ];
    return { html: shop(forms[v] ?? forms[0]) };
  },
};
