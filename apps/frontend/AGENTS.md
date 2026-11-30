# AGENTS.md: Pragyan Paathshala website

## Hard rules
- Use ONLY the design tokens in src/styles/tokens.scss. No hard-coded colors, font sizes, spacing, radii or shadows elsewhere. If a token is missing, ask me.
- Fonts: Fraunces (headings), Mukta (body and Nepali). No other fonts.
- Do NOT add: pill badges with icons, eyebrow labels with dashes, pastel icon squares, green check circles, or card-with-shadow wrappers around whole sections.
- Max 2 card-style sections per page. Prefer full-width bands, dividers and large type.
- No new npm packages without asking.
- Do not rename, move or delete files unrelated to the current task.
- Never invent content (numbers, names, dates, fees, results). Use a marked TODO in the content data file, never on the public page.
- Every change must work at 390px and 1440px.

## Process
- One task at a time. Only touch files needed for it.
- Before editing, list the files you will change and why, then wait for my OK.
- After editing, run: npm run lint && npm run build && npm run test:visual
- If anything fails, fix it or report it. Never skip or disable checks.
- Finish with: files changed, what you did NOT do, open questions.

## Definition of done
- Matches the design reference for that section.
- No console errors. Lighthouse mobile performance not lower than before.
