import { FormEvent, useMemo, useState } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';
import { useI18n } from '../context/I18nContext';

type Msg = { role: 'bot' | 'user'; text: string };

type Pack = {
  name: string;
  role: string;
  greeting: string;
  disclaimer: string;
  placeholder: string;
  send: string;
  chips: { id: string; label: string }[];
  answers: Record<string, string>;
  fallback: string;
  refuseFlag: string;
};

const PACKS: Record<string, Pack> = {
  fr: {
    name: 'Scout',
    role: 'assistant CyberQuest 365',
    greeting:
      "Salut, moi c'est Scout 🧭 — l'assistant de CyberQuest 365 ! Je t'explique la plateforme, le score, les grades et le certificat. Je peux te mettre sur la piste… mais je ne donne jamais les flags ni les solutions : c'est toi le hacker !",
    disclaimer: "Scout est un guide automatisé. Ne lui confie pas d'infos personnelles ni de secrets.",
    placeholder: 'Pose ta question…',
    send: 'Envoyer',
    chips: [
      { id: 'how', label: 'Comment fonctionne CyberQuest 365 ?' },
      { id: 'xp', label: 'Comment marchent le score et l\'XP ?' },
      { id: 'cert', label: 'Comment obtenir le certificat ?' },
      { id: 'today', label: 'Où est la quête du jour ?' },
    ],
    answers: {
      how: "Chaque jour une quête se débloque à 00:00 UTC. Lis la théorie, exploite le sandbox, trouve le flag au format CQ365{…} et soumets-le. Une phase test tourne jusqu'au 31 décembre ; le 1er janvier la saison 2027 démarre et les compteurs sont remis à zéro.",
      xp: "Tu gagnes des XP selon le score (indice utilisés = pénalité) et un bonus si tu résous le jour même. Les grades progressent avec le total d'XP. Le classement compare les joueurs (amis ou global).",
      cert: "En fin de saison, si tu as assez de quêtes validées et d'XP, tu peux émettre un certificat depuis ton profil. Il est vérifiable publiquement via un code unique.",
      today: "Sur l'accueil, la carte en haut montre la quête du jour. Le calendrier (mois en cours) liste toutes les cases ouvertes — clique pour ouvrir le lab.",
      flag: "Je ne donne jamais les flags ni les solutions pas-à-pas. Utilise la théorie, les indices (pénalité de points) et le sandbox. Si tu es bloqué, reformule ce que tu as déjà essayé — je peux orienter sans spoiler.",
      season:
        "Phase test jusqu'au 31 déc. 23:59 UTC. Ensuite reset : XP et soumissions effacés, calendrier 2027 avec une quête par jour réelle.",
      sandbox:
        "Le sandbox est une mini-app volontairement vulnérable dans un iframe. Explore (code source, requêtes, cookies…). Quand tu trouves le flag, il peut se préremplir — clique Valider pour enregistrer les XP.",
    },
    fallback:
      "Je peux t'aider sur : fonctionnement, XP/score, grades, certificat, calendrier, sandbox. Pour une quête précise, regarde la théorie et les indices — pas de spoil ici 😉",
    refuseFlag:
      "Pas de flag ni de solution complète — règle d'or de CyberQuest. Indices côté quête uniquement (avec pénalité).",
  },
  en: {
    name: 'Scout',
    role: 'CyberQuest 365 helper',
    greeting:
      "Hey, I'm Scout 🧭 — CyberQuest 365's helper! I explain the platform, scoring, grades and certificates. I can nudge you in the right direction, but I never give flags or full solutions.",
    disclaimer: 'Scout is an automated guide. Do not share personal or secret data.',
    placeholder: 'Ask a question…',
    send: 'Send',
    chips: [
      { id: 'how', label: 'How does CyberQuest 365 work?' },
      { id: 'xp', label: 'How do score and XP work?' },
      { id: 'cert', label: 'How do I get a certificate?' },
      { id: 'today', label: "Where is today's quest?" },
    ],
    answers: {
      how: 'One quest unlocks every day at 00:00 UTC. Read the theory, exploit the sandbox, submit a CQ365{…} flag. A test phase runs through Dec 31; on Jan 1 the 2027 season starts and progress resets.',
      xp: 'XP depends on score (hints cost points) plus a same-day bonus. Grades track total XP. Leaderboards compare friends or everyone.',
      cert: 'At season end, if you completed enough labs and XP, issue a certificate from your profile. It is publicly verifiable with a unique code.',
      today: 'The home hero card is today\'s quest. The month calendar lists open days — click a card to open the lab.',
      flag: 'I never give flags or step-by-step solutions. Use theory, optional hints (point penalty), and the sandbox. Tell me what you tried and I can hint without spoilers.',
      season: 'Test phase until Dec 31 23:59 UTC. Then reset: XP and submissions wiped; full 2027 calendar.',
      sandbox:
        'The sandbox is a deliberately vulnerable mini-app in an iframe. Explore source, requests, cookies… When you find the flag it may auto-fill — click Submit to save XP.',
    },
    fallback:
      'I can help with: how it works, XP/score, grades, certificate, calendar, sandbox. For a specific quest, use theory and hints — no spoilers here.',
    refuseFlag: 'No flags or full walkthroughs — CyberQuest rule. In-quest hints only (with penalty).',
  },
  de: {
    name: 'Scout',
    role: 'CyberQuest-365-Assistent',
    greeting:
      'Hallo, ich bin Scout 🧭 — der Assistent von CyberQuest 365! Ich erkläre Plattform, Punkte, Ränge und Zertifikat. Hinweise ja, Flags oder Komplettlösungen nie.',
    disclaimer: 'Scout ist ein automatischer Guide. Keine persönlichen oder geheimen Daten senden.',
    placeholder: 'Frage stellen…',
    send: 'Senden',
    chips: [
      { id: 'how', label: 'Wie funktioniert CyberQuest 365?' },
      { id: 'xp', label: 'Wie funktionieren Score und XP?' },
      { id: 'cert', label: 'Wie bekomme ich das Zertifikat?' },
      { id: 'today', label: 'Wo ist die Quest des Tages?' },
    ],
    answers: {
      how: 'Jeden Tag um 00:00 UTC öffnet sich eine Quest. Theorie lesen, Sandbox nutzen, Flag CQ365{…} einreichen. Testphase bis 31. Dez.; am 1. Jan. startet Saison 2027 mit Reset.',
      xp: 'XP hängen vom Score ab (Hinweise kosten Punkte) plus Same-Day-Bonus. Ränge folgen der Gesamt-XP. Rankings: Freunde oder global.',
      cert: 'Am Saisonende kannst du bei genug Quests/XP im Profil ein Zertifikat ausstellen — öffentlich prüfbar per Code.',
      today: 'Die Karte oben auf der Startseite ist die Tagesquest. Der Monatskalender listet offene Tage.',
      flag: 'Keine Flags und keine Komplettlösungen. Nutze Theorie, optionale Hinweise und die Sandbox.',
      season: 'Testphase bis 31. Dez. 23:59 UTC, danach Reset und Kalender 2027.',
      sandbox:
        'Die Sandbox ist eine absichtlich verwundbare Mini-App im Iframe. Flag ggf. vorausgefüllt — Absenden speichert XP.',
    },
    fallback:
      'Ich helfe zu: Ablauf, XP/Score, Ränge, Zertifikat, Kalender, Sandbox. Keine Quest-Spoiler.',
    refuseFlag: 'Keine Flags/Walkthroughs — nur In-Quest-Hinweise (mit Abzug).',
  },
};

function pickAnswer(pack: Pack, text: string): string {
  const q = text.toLowerCase();
  if (/flag|solution|spoiler|walkthrough|réponse|solution|lösung|antwort\s*bitte/.test(q) && /donn|give|gib|comment\s+trouver|how\s+to\s+get|wo\s+ist/.test(q)) {
    return pack.refuseFlag;
  }
  if (/flag|solution|spoiler|walkthrough|lösung/.test(q)) return pack.answers.flag;
  if (/certificat|certificate|zertifikat/.test(q)) return pack.answers.cert;
  if (/xp|score|point|grade|rang|niveau|rank/.test(q)) return pack.answers.xp;
  if (/saison|season|reset|janvier|january|test\s*phase/.test(q)) return pack.answers.season;
  if (/sandbox|labo|labor/.test(q)) return pack.answers.sandbox;
  if (/aujourd|today|jour|daily|heute|quête du jour|quest of the day/.test(q)) return pack.answers.today;
  if (/comment|how|wie|fonction|work|marche|platform|plateforme/.test(q)) return pack.answers.how;
  return pack.fallback;
}

export function HelpBot() {
  const { locale } = useI18n();
  const pack = PACKS[locale] ?? PACKS.en;
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>(() => [{ role: 'bot', text: pack.greeting }]);

  // Reset greeting when language changes
  useMemo(() => {
    setMsgs([{ role: 'bot', text: (PACKS[locale] ?? PACKS.en).greeting }]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locale]);

  function pushBot(text: string) {
    setMsgs((m) => [...m, { role: 'bot', text }]);
  }

  function ask(text: string) {
    const t = text.trim();
    if (!t) return;
    setMsgs((m) => [...m, { role: 'user', text: t }]);
    setInput('');
    const p = PACKS[locale] ?? PACKS.en;
    // chip ids
    const chip = p.chips.find((c) => c.label === t || c.id === t);
    const answer = chip ? p.answers[chip.id] ?? pickAnswer(p, t) : pickAnswer(p, t);
    setTimeout(() => pushBot(answer), 200);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    ask(input);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div
          className="flex w-[min(100vw-2rem,22rem)] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl shadow-black/50"
          role="dialog"
          aria-label={pack.name}
        >
          <header className="flex items-center gap-3 border-b border-slate-800 bg-slate-900 px-4 py-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-lg" aria-hidden>
              🧭
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-slate-100">{pack.name}</p>
              <p className="truncate text-xs text-slate-400">{pack.role}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="flex max-h-[min(60vh,28rem)] flex-col gap-3 overflow-y-auto p-4">
            {msgs.map((m, i) => (
              <div
                key={i}
                className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                  m.role === 'bot'
                    ? 'self-start border border-slate-800 bg-slate-900 text-slate-200'
                    : 'self-end bg-emerald-700 text-white'
                }`}
              >
                {m.text}
              </div>
            ))}
            <div className="flex flex-col gap-2">
              {pack.chips.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => ask(c.label)}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-left text-xs text-slate-200 hover:border-emerald-600"
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={onSubmit} className="flex gap-2 border-t border-slate-800 p-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={pack.placeholder}
              className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-600 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <Send className="h-4 w-4" /> {pack.send}
            </button>
          </form>
          <p className="px-3 pb-3 text-[10px] leading-snug text-slate-500">{pack.disclaimer}</p>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-900/40 hover:bg-emerald-500"
        aria-label={pack.name}
        aria-expanded={open}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </div>
  );
}
