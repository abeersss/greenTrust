# Tabletop Exercise tool

Live at `/en/for-organizations/tabletop-exercise` and `/ar/for-organizations/tabletop-exercise`.
Released 13 Dec 2026 (commit e3cdcfb). Requested by Dr. Abeer Alshammari: a ready tool for tabletop exercises that fits any level and any company, with important scenarios and best practices, a readiness score, and a walk-through of assumptions.

## What it does
A facilitator runs a guided cyber incident exercise with their team in the browser. No sign-up, nothing is stored on a server.

Flow: **setup → scenario → brief → assumptions → injects → results**

1. **Setup**: sector (finance, health, government, education, retail, tech, other), organisation size (small, medium, large) and team level (starter, developing, advanced).
2. **Scenario**: six scenarios, with the ones most relevant to the chosen sector shown first:
   - Ransomware on a Monday morning
   - The urgent transfer and the CEO's voice (payment fraud and deepfake voice)
   - Our supplier was breached
   - Leaked cloud access key
   - AI agent prompt injection
   - Insider threat
3. **Brief**: the situation, objectives and roles.
4. **Assumptions**: four statements per scenario ("we have offline backups", "we know who can approve a payment"…). Answers: true for us (2 points), not sure (0.5), not true (0).
5. **Injects**: timed developments with a decision each. Options score 2 (best practice), 1 (partly) or 0 (risky), with the reason shown after answering. The fourth inject appears only at the advanced level.
6. **Results**: a readiness score per area and overall, the gaps to fix, sector and size notes, print and run-again.

## Scoring
Points roll up into five readiness areas mapped to NIST CSF 2.0 functions:

| Area | CSF |
|---|---|
| Govern and decide | GV |
| Prepare and protect | ID · PR |
| Detect and analyse | DE |
| Respond and communicate | RS |
| Recover and learn | RC |

Readiness bands: Advanced ≥ 80 %, Established ≥ 60 %, Developing ≥ 40 %, otherwise Early.

## Sources of best practice
- NIST SP 800-61 Rev. 3 (April 2025), incident response within CSF 2.0
- NIST SP 800-84, test, training and exercise programmes
- CISA Tabletop Exercise Packages (objectives, injects, discussion questions, after-action review)

## Code
| File | Role |
|---|---|
| `design-system/lib/tabletop/scenarios.ts` | Scenario library, areas, levels, sizes, sector notes (bilingual EN/AR) |
| `design-system/components/tabletop/tabletop-exercise.tsx` | Client component: steps, scoring, results, print |
| `design-system/app/[locale]/for-organizations/tabletop-exercise/page.tsx` | Page, metadata and SEO |
| Navbar and sitemap | Entry under For Organizations |

## Adding a scenario
Add an object to `SCENARIOS` in `scenarios.ts` with `id`, bilingual `title`, brief, 4 `assumptions` (each with `area` and `fix`) and 4 `injects` (the 4th `advancedOnly: true`), each inject with 3 options scored 2/1/0 and a `why`. Add the id to `SECTOR_TOP` for sectors where it should appear first.

## Testing done at release
Full Playwright flow in English (desktop 1280 px) and Arabic (iPhone 13): every step, scoring, results and print. Only the pre-existing development hydration warnings appeared.
