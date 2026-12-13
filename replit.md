# Pocket Player

Pocket Player is an Android-focused music player for importing and playing audio stored on the device.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/mobile/app/index.tsx` — library, search, player controls, favorites, and queue
- `artifacts/mobile/contexts/MusicContext.tsx` — audio playback and local library state
- `artifacts/mobile/constants/colors.ts` — Pocket Player light and dark palettes

## Architecture decisions

- Audio files are copied into the app's private document storage; library data, favorites, and queue state use AsyncStorage.
- The player uses the system file picker instead of requesting broad access to device storage.
- The app is local-first and does not require a backend or account.

## Product

- Import multiple audio files from the device and browse or search the local library.
- Play, pause, seek, skip tracks, save favorites, and manage an up-next queue.
- Continue playback in the background with system media controls.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
