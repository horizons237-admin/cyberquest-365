# CyberQuest 365 — challenge pool

Playable labs are **templates** × **variants**, not one-off files per calendar day.

## Layout

| Path | Role |
|------|------|
| `types.ts` | `ChallengeTemplate`, `VariantContent`, sandbox types |
| `engine.ts` | HTML helpers (`page`, `flagBox`, `esc`) |
| `miniSql.ts` | Tiny SQL WHERE evaluator for SQLi labs |
| `registry.ts` | `TEMPLATES`, `SKILL_ORDER`, `SCHEDULE`, `scheduledChallenge()` |
| `templates/*.ts` | One skill engine each |

## Pool (10 templates × 8 variants ≈ 80 combos)

| ID | Category | Surfaces (summary) |
|----|----------|--------------------|
| `recon` | WEB | HTML comment, headers, robots, sitemap, `.git/config`, meta, source map, backup |
| `client-auth` | WEB | plaintext, base64, reverse codes, XOR, ROT13, split, char array, comment decoy |
| `tampering` | WEB | hidden price, discount %, JSON API, negative qty, free_shipping, FX mult, qty=0, coupon |
| `idor` | WEB | plain id, base64, md5, UUID leak, hex, support queue, INV- prefix, JSON API |
| `session` | WEB | base64, hex, md5 checksum, sha256 no key, cookie-shaped, weak HMAC, split blobs, nested claims |
| `path-traversal` | WEB | raw `../`, filter once, double-decode, absolute path, slash-only, `%00`, strip prefix, `/../` once |
| `sqli` | WEB | comment bypass, OR tautology, OR filter, single-row, case blacklist, no spaces, admin banned, quotes stripped |
| `xss` | WEB | raw HTML, script strip, no script tags, attr breakout, onerror ban, `javascript:`, one-pass script, single-quote attr |
| `llm-guard` | IA_LLM | prefix/suffix/middle window, food lines, even lines, topic bag, first sentence, URL-decode window |
| `open-redirect` | WEB | open next=, protocol-relative, prefix `/`, substring domain, strip scheme, decode+path, `javascript:` case, nested next |

## Scheduling

- Default: `(month, day) → SKILL_ORDER[(month*17+day*3) % N]`, variant `min(7, floor((day-1)/4))`
- January: progressive WEB track (includes `open-redirect`, soft on early `llm-guard`)
- February: `llm-guard` only, variants 0–7
- `scheduledChallenge()` always clamps variant to `template.variants.length - 1`

## Adding a template

1. Implement `ChallengeTemplate` in `templates/<name>.ts` with **8** `variants` when possible.
2. Register in `TEMPLATES` / `SKILL_ORDER` in `registry.ts`.
3. Prefer new **variants** over new templates until the skill is deep enough.

## Deploy

```bash
git pull origin main
docker compose build api && docker compose up -d api
```
