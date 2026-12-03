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

## Rules for every screen

- Each screen has loading, empty and error states.
- Components use design tokens only, never literal colours, radii or shadows.
- Icons come only from `lucide-react`.
- At most one signature effect per screen, placed on a moment that matters (sources streaming in, credits settling, a run finishing).

## Credits

Libraries and component sources are listed above, and new ones are added here as they come in.
