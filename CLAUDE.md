# postharmonic-web

Read `PRODUCT.md` for who this is for, `DESIGN.md` for the design system, and `docs/screens.md` for what each screen shows.

## Commands

- `pnpm build` only bundles. `pnpm check` lints, builds, then type-checks, in that order because `vite build` writes `src/routeTree.gen.ts`, which `tsc` needs. A type error does not block a deploy build.
- The API client in `src/client` is generated from postharmonic's `openapi.json` with `@hey-api/openapi-ts`, and committed so the build needs no Python. It calls `/api` on its own origin; Vite proxies `/api` in development.
- pnpm refuses to add or remove a package while the lockfile holds an entry published under 24 hours ago (`ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`). Wait, or pin an older version. Do not turn the check off.

## Gotchas

- TypeScript stays on 6.x. TypeScript 7 exports only `lib/version.cjs` at the package root, so `@hey-api/openapi-ts`, which imports the classic compiler API from `typescript`, fails under it.
- The React Compiler is on. Do not hand-write `useMemo` or `useCallback` for memoization.
- `src/components/ui` holds vendored shadcn primitives on Base UI, kept in upstream form and excluded from Biome. Change one only with a patch marked `// Local patch:`. Re-adding a primitive with the shadcn CLI's overwrite drops its patch, so re-apply it.
- A skin is one CSS file in `src/skins`, chosen by `data-skin` on `<html>`; dark mode is the `dark` class. Change either only through `setAppearance` in `src/lib/appearance.ts`, which drives the view-transition wipe. The inline script in `index.html` reads the same `ph:skin` and `ph:theme` storage keys before first paint, so a key renamed in one place must be renamed in both.
- `text-sm` is 13px here, so shadcn controls match the body size.
- shadcn radius names map by role: `rounded-lg` is control, `rounded-md` and `rounded-sm` are chip, `rounded-xl` is overlay, `rounded-4xl` is pill. `rounded-full` is for status dots only.
- `brand` is a fill and `brand-ink` is the same signal as text. `text-primary` and `text-brand` vanish in the Enamel light skin.
- Agentation is a development tool under PolyForm Shield. It must never reach the production bundle; the README has the mount and the check.
