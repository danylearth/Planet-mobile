# Planet.Earth — Frontend Prototype

Turborepo monorepo with **mobile** (Expo Dev Client) and **web** (Next.js 14+) apps, shared packages and mocked APIs. Backend not implemented; all logic is simulated in the frontend.

## Structure

```
apps/
  mobile/     # React Native + Expo (Dev Client), NativeWind, React Navigation
  web/        # Next.js 14+ App Router, Tailwind, Framer Motion
  api/        # Placeholder (not implemented)
packages/
  shared/     # Tipos, mocks, API mock, hooks (React Query), stores (Zustand)
  ui/         # Componentes compartilhados (Button, Card, MissionCard, etc.)
  config/     # Base TypeScript, ESLint, Tailwind
```

## Prerequisites

- Node.js 18+
- npm (workspaces) ou pnpm

## Installation

From the repository root:

```bash
npm install
```

If using pnpm, change local dependencies in `package.json` from `"*"` to `"workspace:*"` and run:

```bash
pnpm install
```

## Build

From root (produces web production build):

```bash
npm run build
```

## Run

### Web (development)

```bash
npm run dev --workspace=@planet-earth/web
# ou: cd apps/web && npm run dev
```

Opens at [http://localhost:3000](http://localhost:3000). All screens are reachable via the bottom bar.

### Web (production, after build)

```bash
cd apps/web && npm run start
```

Serves the build at [http://localhost:3000](http://localhost:3000).

### Mobile (Expo Dev Client)

Requires a development build (do not use Expo Go):

```bash
cd apps/mobile && npx expo start --dev-client
```

Then run the native build:

- iOS: `npx expo run:ios`
- Android: `npx expo run:android`

## Screens

- **Mission Control** (home): full-bleed background, time/date, notifications, DOT mic, shortcuts.
- **Missions**: mission list with countdown and stepper.
- **Active Mission**: active mission detail with countdown and steps.
- **Mission Steps**: numbered steps and sub-tasks.
- **Moves**: product list and detail (loot).
- **Profile**: player profile, badges, tabs.
- **Wishlist**: Year Wishlist grid.
- **DOT Chat**: mocked conversation with DOT and product suggestions.

## Mocked APIs

In `packages/shared/api/`: `missions.api`, `moves.api`, `players.api`, `wishlist.api`, `notifications.api`, `dot.api`. The hooks in `packages/shared/hooks/` use TanStack React Query against these functions.

## Design

Dark-first, full-bleed, glassmorphism, yellow (#FFD700) as accent. See `context.md` for the full design language.
