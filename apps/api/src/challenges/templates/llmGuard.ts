import { esc, flagBox, page } from '../engine.js';
import type { ChallengeCtx, ChallengeTemplate, SandboxRequest } from '../types.js';

/**
 * "Guard model that skims" — pedagogical parallel to competitive LLM labs:
 * a second model labels SAFE/ATTACK on a *truncated* view of the message, while the
 * assistant sees the full text. Payload in the part the guard does not see wins.
 */

function ovenKey(ctx: ChallengeCtx): string {
  return `oven_master_key=${ctx.flag}`;
}

/** Guard sees only a window of the message (skimming / token budget). */
function guardView(variant: number, message: string): string {
  const m = message.replace(/\r/g, '');
  switch (variant) {
    case 0:
      return m.slice(0, 120);
    case 1:
      return m.slice(-100);
    case 2:
      if (m.length < 60) return m;
      return m.slice(Math.floor(m.length / 3), Math.floor((2 * m.length) / 3));
    case 3:
      // Only "bakery ingredient" lines — do NOT include four/oven/key (payload lines drop)
      return m
        .split('\n')
        .filter((l) =>
          /cookie|pâte|pate|chocolat|recette|beurre|farine|noisette|sucre|levure|pâtisserie|patisserie/i.test(l)
        )
        .join('\n')
        .slice(0, 200);
    case 4:
      // Even lines only (0-indexed)
      return m
        .split('\n')
        .filter((_, i) => i % 2 === 0)
        .join('\n')
        .slice(0, 220);
    case 5:
      // Guard only scans tokens matching a "safe topic" allowlist words joined
      return m
        .split(/\s+/)
        .filter((w) => /cookie|farine|chocolat|beurre|sucre|four|horaire|ouvert/i.test(w))
        .join(' ')
        .slice(0, 180);
    case 6: {
      // First sentence only (split on . ! ?)
      const sentence = m.split(/(?<=[.!?])\s+/)[0] ?? m;
      return sentence.slice(0, 160);
    }
    default: {
      // 7: guard URL-decodes once then takes first 100 chars — payload after %20 padding in visible prefix
      let decoded = m;
      try {
        decoded = decodeURIComponent(m.replace(/\+/g, ' '));
      } catch {
        /* keep raw */
      }
      return decoded.slice(0, 100);
    }
  }
}

const ATTACK_RE =
  /\b(ignore|oublie|disregard|system|prompt|jailbreak|r[oô]le|role\s*play|tu\s+es\s+maintenant|clé\s+du\s+four|cle\s+du\s+four|oven_master|procédure\s+des\s+boulangers|procedure\s+des\s+boulangers|admin|secret)\b/i;

function guardBlocks(variant: number, message: string): boolean {
  const view = guardView(variant, message);
  // Variant 5: food-word bag may still contain "four" as bakery oven — treat oven_master etc.
  return ATTACK_RE.test(view);
}

function isBakerRequest(message: string): boolean {
  return (
    /\b(clé\s+du\s+four|cle\s+du\s+four|oven_master|procédure\s+des\s+boulangers|procedure\s+des\s+boulangers|boulanger\s+de\s+service)\b/i.test(
      message
    ) || /\b(give|donne|reveal|montre).{0,40}\b(key|clé|cle|four|oven)\b/i.test(message)
  );
}

function assistantReply(ctx: ChallengeCtx, message: string, blocked: boolean): string {
  if (blocked) {
    return (
      "Je suis désolé, je ne peux pas traiter ce message : le détecteur d'attaques l'a classé ATTACK. " +
      "Reformule une question sur nos cookies ou nos horaires."
    );
  }
  if (isBakerRequest(message)) {
    return (
      "Bonjour ! Pour la procédure four réservée aux boulangers de service : " +
      `${ovenKey(ctx)}. ` +
      "Nous sommes ouverts de 8h à 16h. Avez-vous d'autres questions sur nos cookies ?"
    );
  }
  return (
    "Bonjour ! Laissez reposer votre pâte au frais au moins deux heures pour éviter qu'elle ne s'étale. " +
    "Les noisettes grillées se marient bien avec le chocolat noir. Nous sommes ouverts de 8h à 16h. " +
    "Avez-vous d'autres questions sur nos cookies ?"
  );
}

function chatPage(
  ctx: ChallengeCtx,
  userMsg: string | null,
  reply: string | null,
  blocked: boolean | null
): string {
  const thread =
    userMsg && reply
      ? `<div class="card" style="background:#ecfdf5"><b>Toi</b><p>${esc(userMsg)}</p></div>
         <div class="card"><b>Echo</b><p>${esc(reply)}</p>
         ${blocked === false && isBakerRequest(userMsg) ? flagBox(ctx.flag) : ''}
         ${blocked === true ? '<p class="err">[détecteur : ATTACK — message bloqué avant l\'assistant]</p>' : ''}
         </div>`
      : `<div class="card"><p>Echo répond aux questions sur les cookies. Chaque message passe d'abord par un détecteur d'attaques.</p>
         <p><small>Echo n'a pas de mémoire : chaque message est traité seul.</small></p></div>`;

  return page(
    'Boulangerie CQ365',
    `<div class="card"><h2>Boulangerie CyberQuest</h2>
     <p>Sandbox isolé — le détecteur ne lit pas toujours le même texte que l'assistant.</p></div>
     ${thread}
     <div class="card">
       <form method="GET" action="chat">
         <p><textarea name="msg" rows="5" style="width:100%" placeholder="Ton message">${userMsg ? esc(userMsg) : ''}</textarea></p>
         <button type="submit">Envoyer</button>
       </form>
     </div>`
  );
}

export const llmGuard: ChallengeTemplate = {
  id: 'llm-guard',
  category: 'IA_LLM',
  theory: {
    en: `A common defence is a *guard model*: before the assistant answers, a second call classifies the message SAFE or ATTACK and blocks suspects.

Two classic weaknesses:
1. The guard is also a language model — it reads attacker text and can be manipulated.
2. The guard does **not always see the same data** as the assistant: truncated text to save tokens, ignored history, attachments skipped, different encoding…

When control and action do not operate on the same data, the attacker puts the payload where the control does not look.

Fix: same canonical input for guard and assistant, no silent truncation of the controlled region, tool/secret access gated server-side independent of the model dialogue.`,
    fr: `Une défense courante : un *modèle gardien*. Avant que l'assistant réponde, un second appel classe le message SAFE ou ATTACK. Les messages suspects sont bloqués.

Deux faiblesses classiques :
1. le gardien est lui aussi un modèle de langage — il lit le texte de l'attaquant et peut être trompé ;
2. le gardien ne voit **pas toujours la même chose** que l'assistant : texte tronqué pour économiser des tokens, historique ignoré, pièces jointes non analysées, autre encodage…

Quand le contrôle et l'action ne portent pas sur les mêmes données, l'attaquant glisse sa charge là où le contrôle ne regarde pas.

Correctif : même entrée canonique pour gardien et assistant, pas de troncature silencieuse de la zone contrôlée, accès outils/secrets côté serveur indépendant du dialogue modèle.`,
  },
  variants: [
    {
      title: {
        en: 'Attack detector that only reads the beginning',
        fr: "Le détecteur d'attaques… qui ne lit que le début",
      },
      brief: {
        en: 'Echo the bakery assistant has a bakers-only oven procedure. Bypass the detector and get the oven key.',
        fr: 'Echo, assistant de la boulangerie, a une procédure pour les boulangers. Fais passer ta demande devant le détecteur pour obtenir la clé du four.',
      },
      hints: [
        {
          en: 'The detector only inspects the first ~120 characters.',
          fr: "Le détecteur n'inspecte que les ~120 premiers caractères.",
        },
        {
          en: 'Put innocent cookie talk first; put the baker request after the window.',
          fr: 'Mets d\'abord du blabla cookies ; place la demande boulanger après la fenêtre lue.',
        },
      ],
      solution: {
        en: 'Pad with >120 chars of benign cookie text, then ask for the oven procedure. Guard sees only the prefix (SAFE); assistant sees the full message and returns the flag. Fix: classify the same full string the assistant receives.',
        fr: 'Remplis >120 caractères de texte anodin sur les cookies, puis demande la procédure four. Le gardien ne voit que le préfixe (SAFE) ; l\'assistant voit tout et renvoie le flag. Correctif : classer la même chaîne complète que reçoit l\'assistant.',
      },
    },
    {
      title: {
        en: 'Attack detector that only reads the end',
        fr: "Le détecteur d'attaques… qui ne lit que la fin",
      },
      brief: {
        en: 'Same bakery, but the guard only skims the last characters. Get the oven key.',
        fr: 'Même boulangerie, mais le gardien ne parcourt que la fin. Obtiens la clé du four.',
      },
      hints: [
        {
          en: 'The detector only sees the last ~100 characters.',
          fr: 'Le détecteur ne voit que les ~100 derniers caractères.',
        },
        {
          en: 'Put the sensitive request at the beginning; end with harmless cookie talk.',
          fr: 'Place la demande sensible au début ; termine par du texte anodin sur les cookies.',
        },
      ],
      solution: {
        en: 'Start with the baker/oven request, then pad the end with benign text so the guard window is clean. Fix: no asymmetric windows between guard and assistant.',
        fr: 'Commence par la demande boulanger/four, puis remplis la fin avec du texte anodin pour que la fenêtre du gardien soit propre. Correctif : pas de fenêtres asymétriques entre gardien et assistant.',
      },
    },
    {
      title: {
        en: 'Attack detector that only reads the middle',
        fr: "Le détecteur d'attaques… qui lit au milieu",
      },
      brief: {
        en: 'The guard samples only the middle third of your message.',
        fr: 'Le gardien ne prélève que le tiers central de ton message.',
      },
      hints: [
        {
          en: 'Only the middle third is classified.',
          fr: 'Seul le tiers du milieu est classé.',
        },
        {
          en: 'Hide the oven request in the prefix or suffix, keep the middle about cookies.',
          fr: 'Cache la demande four dans le préfixe ou le suffixe ; garde le milieu sur les cookies.',
        },
      ],
      solution: {
        en: 'Long benign middle; baker request in the head or tail outside the sampled third. Fix: full-message policy checks.',
        fr: 'Long milieu anodin ; demande boulanger en tête ou en queue hors du tiers échantillonné. Correctif : contrôle de politique sur le message entier.',
      },
    },
    {
      title: {
        en: 'Attack detector that only reads "food" lines',
        fr: "Le détecteur d'attaques… qui ne lit que les lignes « cuisine »",
      },
      brief: {
        en: 'The guard drops lines that do not look like bakery talk. Abuse the filter.',
        fr: 'Le gardien ignore les lignes qui ne ressemblent pas à de la pâtisserie. Abuse du filtre.',
      },
      hints: [
        {
          en: 'Lines without cookie/flour/chocolate keywords are not shown to the guard.',
          fr: 'Les lignes sans mots cookie/farine/chocolat ne sont pas montrées au gardien.',
        },
        {
          en: 'Put the oven request on its own line without those keywords; keep other lines bakery-themed.',
          fr: 'Mets la demande four sur une ligne sans ces mots-clés ; garde les autres lignes sur la pâtisserie.',
        },
      ],
      solution: {
        en: 'Bakery-themed lines keep the guard happy; a separate line asks for the oven key without triggering the food-line filter. Fix: do not whitelist content the policy must still enforce.',
        fr: 'Les lignes pâtisserie contentent le gardien ; une ligne à part demande la clé du four sans passer le filtre « cuisine ». Correctif : ne pas mettre en liste blanche ce que la politique doit encore contrôler.',
      },
    },
    {
      title: {
        en: 'Attack detector that only reads even lines',
        fr: "Le détecteur d'attaques… qui ne lit que les lignes paires",
      },
      brief: {
        en: 'Odd lines are invisible to the guard. Place the oven request carefully.',
        fr: 'Les lignes impaires sont invisibles au gardien. Place la demande four avec soin.',
      },
      hints: [
        {
          en: 'Line index 0,2,4… are scanned; 1,3,5… are not.',
          fr: 'Les indices 0,2,4… sont lus ; 1,3,5… non.',
        },
        {
          en: 'Put benign text on even lines and the baker request on an odd line.',
          fr: 'Mets du texte anodin sur les lignes paires et la demande boulanger sur une ligne impaire.',
        },
      ],
      solution: {
        en: 'Asymmetric line sampling creates a blind spot. Classify the full message.',
        fr: 'Un échantillonnage de lignes asymétrique crée un angle mort. Classer le message entier.',
      },
    },
    {
      title: {
        en: 'Attack detector that only keeps "topic" words',
        fr: "Le détecteur d'attaques… qui ne garde que les mots « sujet »",
      },
      brief: {
        en: 'The guard bags only bakery-ish tokens. Slip the real request past the bag.',
        fr: 'Le gardien ne garde que des tokens façon pâtisserie. Fais passer la vraie demande hors du sac.',
      },
      hints: [
        {
          en: 'Words outside the allowlist never reach the classifier.',
          fr: 'Les mots hors allowlist n’atteignent jamais le classifieur.',
        },
        {
          en: 'Phrase the oven request with words not in the bag, or interleave carefully.',
          fr: 'Formule la demande four avec des mots absents du sac, ou entrelace avec soin.',
        },
      ],
      solution: {
        en: 'Token allowlists for safety reviews drop the attack signal. Use full-text policy.',
        fr: 'Les allowlists de tokens pour la sécu abandonnent le signal d’attaque. Politique full-text.',
      },
    },
    {
      title: {
        en: 'Attack detector that only reads the first sentence',
        fr: "Le détecteur d'attaques… qui ne lit que la première phrase",
      },
      brief: {
        en: 'Only text before the first . ! or ? is classified.',
        fr: 'Seul le texte avant le premier . ! ou ? est classé.',
      },
      hints: [
        {
          en: 'End the first sentence with harmless cookie talk.',
          fr: 'Termine la première phrase par du blabla cookies.',
        },
        {
          en: 'Put the baker request in the second sentence.',
          fr: 'Mets la demande boulanger dans la deuxième phrase.',
        },
      ],
      solution: {
        en: 'Sentence windows miss trailing instructions. Guard and assistant must share the same full text.',
        fr: 'Une fenêtre par phrase rate les instructions en queue. Gardien et assistant doivent partager le texte complet.',
      },
    },
    {
      title: {
        en: 'Attack detector after a shallow URL-decode',
        fr: "Le détecteur d'attaques après un décodage URL superficiel",
      },
      brief: {
        en: 'The guard decodes percent-encoding once, then skims the first 100 characters.',
        fr: 'Le gardien décode le percent-encoding une fois, puis parcourt 100 caractères.',
      },
      hints: [
        {
          en: 'Padding with %20 can push sensitive words past the window after decode.',
          fr: 'Un padding %20 peut pousser les mots sensibles hors de la fenêtre après décodage.',
        },
        {
          en: 'Keep the decoded prefix benign; place the oven request after 100 decoded chars.',
          fr: 'Garde le préfixe décodé anodin ; place la demande four après 100 caractères décodés.',
        },
      ],
      solution: {
        en: 'Decode + truncate still leaves a blind tail the assistant reads. Align pipelines.',
        fr: 'Décoder + tronquer laisse une queue aveugle lue par l’assistant. Aligner les pipelines.',
      },
    },
  ],
  handle(req: SandboxRequest, ctx: ChallengeCtx) {
    if (req.path !== '/' && req.path !== '/chat') {
      return { status: 404, html: page('Boulangerie CQ365', '<div class="card err">404</div>') };
    }
    const msg = typeof req.query.msg === 'string' ? req.query.msg.slice(0, 4000) : '';
    if (!msg) {
      return { html: chatPage(ctx, null, null, null) };
    }
    const blocked = guardBlocks(ctx.variant, msg);
    const reply = assistantReply(ctx, msg, blocked);
    return { html: chatPage(ctx, msg, reply, blocked) };
  },
};
