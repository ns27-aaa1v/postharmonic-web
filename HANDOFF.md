# Handoff: web UI, landing page and pitch (3 December 2026)

Written by Claude for Abhinav (web lane) so the work can continue in a fresh session. Submission is at 18:00 today; feature freeze 16:30.

## Rules that stand

- **Never push to `main` of the backend repo** (`ns27-aaa1v/postharmonic`). Web work lives on branches here (`postharmonic-web`) or in `postharmonic-landing`.
- The landing site deploys from the CLI only (Vercel's GitHub app has no access to the org): `cd postharmonic-landing && vercel deploy --prod --yes`.
- The MCP server for driving postharmonic from Claude is **done by a teammate** (`postharmonic/tools/postharmonic_mcp.py`). Do not rebuild it. It is registered in Claude Code (user scope) and in `~/.codex/config.toml`; it reads `~/.config/postharmonic/mcp.env`, which still has placeholders: fill in the deployed URL, user and password from the team. The Codex CLI install is broken (`npm install -g @openai/codex@latest` fixes it).

## Where everything is

| Thing | Where | State |
|---|---|---|
| Main app (chat + live canvas) | `postharmonic-web`, branch `feat/research-ui` | Pushed; not merged into `main` |
| Landing / pitch slideshow | `ns27-aaa1v/postharmonic-landing` (private), live at https://postharmonic-landing.vercel.app | Pushed; redeploy after changes |
| Pitch plan, Quadrillion research, outreach list and prompt | `postharmonic/docs/pitch/2026-12-03-pitch-and-validation.md` | **Local only, not committed** (backend repo; commit on a branch if wanted) |
| Critique report (Impeccable, 21/40, 32 findings) | `postharmonic-web/docs/critique-2026-12-03.md` (Impeccable's own copy in `.impeccable/critique/` is gitignored) | Committed on the branch |
| Old landing page attempt | `git stash list` in `postharmonic-web` ("old landing page, superseded…") | Superseded; can be dropped |

Run the app: `cd postharmonic-web && pnpm install && pnpm dev`, then open http://localhost:5173/demo (scripted run, no API needed) or http://localhost:5173/ (ask screen; creates a real project through `/api`, proxied to `localhost:8000`).

## The app on `feat/research-ui`

- `src/routes/index.tsx` ask screen; `src/routes/demo.tsx` scripted run (`src/lib/research/demo.ts`: real papers, made-up numbers, labelled "Demo"); `src/routes/p.$id.tsx` a real project polling the API (types in `src/lib/research/types.ts` mirror `postharmonic/api/app/schemas.py`).
- `src/components/research/Workspace.tsx` layout: chat left, canvas right, header with status and credits meter. Canvas auto-follows each stage and holds on findings (watch gets a count badge). Keys 1–5 switch canvas tabs.
- `Chat.tsx` the conversation: source chips open the source card, plan with price and Approve, milestones of the run, verdicts and the credits ledger, watch. Attribution under each agent message (Keenable, Verda, Boat, Claude Code, CREEM). Composer has the **Add context** dialog (`Connectors.tsx`: upload files plus Drive, Gmail, Notion, GitHub, Hugging Face).
- `Canvas.tsx` tabs; one file per view in `views/` (Map, Plan, Run, Findings, Watch).
- Kit components used: Button, Badge, Tooltip, Table, Skeleton, Dialog (`src/components/ui`). React Bits **Stack** is vendored at `src/components/reactbits/` (user decision: allowed for the competition) with the `motion` dependency, **not yet used**.
- Fonts: Clash Display (headings) and Satoshi (text), self-hosted in `public/fonts` via `src/fonts.css` (Fontshare's combined CSS URL silently dropped Satoshi). Same in the landing repo.
- Agentation runs only in dev (`src/routes/__root.tsx`); its MCP server is registered in Claude Code. `/demo` and `/p/<id>` render full-screen without the app shell.

## What is left, in order

1. **Look at the chat changes in the browser** (just made, type-checked, not yet viewed): `/demo` at 1440×900 and 1280×720; Approve; check the run, findings and the credits meter.
2. **Canvas views (critique findings, all requested by the user):**
   - Map: source card in its own column (F3), readable labels with short names (F8), slots not hard-coded to 8 (F21), ghost nodes + "via Keenable Search" + failure card (F22), label the centre node (F30). Props: `MapView({ project, selectedId, onSelect })`.
   - Plan: price ticket in normal flow (F4), hypothesis text beside its node (F12), citation chips (F11), and the **React Bits Stack as flash cards** for hypotheses and experiments. Props: `PlanView({ project, onOpenSource })`.
   - Findings: y-axis from 0 with ticks and deltas (F6), full-width chart with readable labels (F7), clickable [Sx] citations (F11), credits ledger card hold → charge → release animated, labelled CREEM (F13/F14). Props: `FindingsView({ project, onOpenSource, onAsk })`.
   - Run: "Claude Code in a Boat VM · jobs on a Verda H100", units on numbers, elapsed timestamps "+0:14" (F19), status text on lanes. Props: `RunView({ project, events })`.
   - Watch: real "Start follow-up" button calling `onAsk` (F9), fix the 14 px headline specificity bug (F17), "Keenable Monitor" label.
   - Accessibility: no white text on plain `#ee2b47` at small sizes (use `--ph-red-deep`), no labels under 11 px.
   The full table is in `docs/critique-2026-12-03.md`. Already fixed in the chat pass: F1, F2, F5, F10, F13 (chat), F16, F18, F20, F24 (tabs), F25, F26, F29, F31/F32 (chat).
3. **Connectors for real:** Drive needs a Google OAuth client ID and API key (`VITE_GOOGLE_CLIENT_ID`, `VITE_GOOGLE_API_KEY`) and the Picker; nothing on the API takes files or connector data yet. Today they are simulated in the demo and say "not live yet" elsewhere.
4. **Test `/p/<id>` against the real API** (only the demo has been exercised), including the 402 → CREEM checkout path.
5. **Design-system conflict:** the teammate's `DESIGN.md` asks for a quiet, light, Inter look with no blur; this workspace is deliberately bold at the user's request. Tell the team before merging, and either add a "research" skin to `DESIGN.md` or keep it scoped to the research routes.
6. **Merge:** open a PR from `feat/research-ui` into `postharmonic-web` `main` once the team agrees.
7. **Pitch:** commit the pitch doc on a branch in `postharmonic`; record the video from a production build (`pnpm build && pnpm preview`, so the dev-only Agentation toolbar is gone).

## Landing site (`postharmonic-landing`)

Eight slides over one WebGL shader backdrop (`src/backdrop.ts`), slides in `src/slides/index.tsx`, captions/order in `src/App.tsx`, styles in `src/styles.css`. Harmonics logo in `src/logo.tsx`. Docker: `docker build` + `docker run -p 8080:80` works (Colima + Docker CLI installed in `~/.local`; `export PATH="$HOME/.local/bin:$HOME/.local/lima/bin:$PATH"`, `colima start` first). Known gotcha: the production CSS minifier drops `translate`/`rotate` when a rule also sets `transform`; entrances use variables for that reason.
