# postharmonic-web

The web app for [postharmonic](https://github.com/ns27-aaa1v/postharmonic): ask a research question, see the frontier map, approve a priced plan, watch the run, read the findings. The product design and the API contract are in postharmonic's `docs/superpowers/specs/2026-12-03-postharmonic-design.md`.

## Stack

React 19, Vite 8, TypeScript 6, TanStack Router and TanStack Query, Tailwind 4, the React Compiler, Biome, pnpm.

The API client is generated with `@hey-api/openapi-ts` from `openapi.json` in the postharmonic repo. In development Vite proxies `/api` to the API. In production Caddy on the Verda host serves this build and the API from one origin.

## Component sources

This repo is public, so every component must come from a licence that allows redistribution.

| Source | Use | Licence |
|---|---|---|
| [shadcn/ui](https://ui.shadcn.com) on [Base UI](https://base-ui.com) | Primitives (button, dialog, table, tabs, command, toasts), vendored | MIT |
| [Beautiful UI](https://www.beautifului.dev) | Agent surfaces: the run log, step and tool-call rows | MIT |
| [Panelo UI](https://www.paneloui.com) | Data surfaces: metrics, charts, the credits ledger | Free tier MIT |
| [libraries.dev](https://libraries.dev) | Effects, at most one per screen | MIT packages |
| [21st.dev](https://21st.dev) | Single standout pieces | Per component: use only ones marked `mit`; installs need an API key |
| [lucide-react](https://lucide.dev), Inter, JetBrains Mono, sonner, cmdk | Icons, type, toasts, command menu | Open licences |

React Bits is not used: it is MIT with Commons Clause, which forbids redistributing its components.

## Visual feedback with Agentation (development only)

[Agentation](https://www.agentation.com/) lets you click elements in the running app, annotate them, and hand the annotations (selectors, source paths, component tree) to Claude Code.

```sh
pnpm add -D agentation
claude mcp add agentation -- npx -y agentation-mcp server   # then restart Claude Code
npx agentation-mcp doctor                                    # checks the MCP setup
```

Mount it only in development, through a dynamic import so the production bundle never contains it:

```tsx
const Agentation = import.meta.env.DEV
  ? lazy(() => import("agentation").then((m) => ({ default: m.Agentation })))
  : null;
// in the root layout:
{Agentation && <Suspense><Agentation endpoint="http://localhost:4747" /></Suspense>}
```

After `pnpm build`, `grep -ri agentation dist/` must print nothing. Agentation is licensed under PolyForm Shield 1.0.0, not MIT. Using it as a development tool is fine, but it must not ship in the app.

## Rules for every screen

What each screen shows, and which two are the showpieces, is in [`docs/screens.md`](docs/screens.md).

- Each screen has loading, empty and error states.
- Components use design tokens only, never literal colours, radii or shadows.
- Icons come only from `lucide-react`.
- At most one signature effect per screen, placed on a moment that matters (sources streaming in, credits settling, a run finishing).

## Credits

Setup adapted from the team's pre-event starter kit (FastAPI, Postgres compose, justfile; React shell, tokens and vendored shadcn primitives).

Libraries and component sources are listed above, and new ones are added here as they come in.
