# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm start` — Expo dev server (Metro). Must run in the user's interactive terminal so they can press `r`/`j`.
- `npm run android` / `npm run ios` — native dev build via `expo run:*`.
- `npm run web` — web preview.
- `npm run typecheck` — `tsc --noEmit` (strict mode).
- `npm run lint` — `expo lint`.

No test runner is configured.

For wireless ADB + dev client on a physical Android device, use the `expo-wireless-dev` agent (see `.claude/agents/expo-wireless-dev.md`). It sets up the connection only — Metro must still be started by the user.

## Architecture

This is an **Expo Router (SDK 52, new arch enabled)** React Native app — the mobile port of a Next.js web app. It talks to **two separate backends** (buyer + seller) and is split along that same seam throughout.

### Routing (`app/`)
File-based via `expo-router` with typed routes. Root [app/_layout.tsx](app/_layout.tsx) loads Pathway Extreme + JetBrains Mono fonts, gates splash on font load, and wraps the tree in `GestureHandlerRootView` → `SafeAreaProvider` → `AuthProvider`. Headers are disabled globally; screens render their own chrome.

Top-level flow: `index` → `intro` → `role` → `login` → `otp` → `onboarding/{buyer,seller}` → role-scoped stacks `buyer/` and `seller/`. Dynamic routes: [app/buyer/car/[id].tsx](app/buyer/car/%5Bid%5D.tsx), [app/seller/listing/[id].tsx](app/seller/listing/%5Bid%5D.tsx).

### API layer ([src/lib/api.ts](src/lib/api.ts))
Single `api` client with path-based backend routing — **this is the key abstraction to respect**:

- `/api/sell/*` and `/api/voice/*` → `env.sellerApiUrl`
- everything else (`/api/auth/*`, buyer routes) → `env.buyerApiUrl`

Auth headers (`Authorization: Bearer <token>`, `X-Phone: <phone>`) are **lazily injected on every request** from AsyncStorage, so login/logout doesn't require re-instantiating the client. Errors throw `ApiError` with `status` + `body`. This mirrors Next.js rewrites in the web app — do not bypass `resolveBase` by hardcoding URLs.

### Env config ([src/lib/env.ts](src/lib/env.ts))
Resolution order: `EXPO_PUBLIC_BUYER_API_URL` / `EXPO_PUBLIC_SELLER_API_URL` → `app.json` `extra.{buyerApiUrl,sellerApiUrl}` → fallback `https://api.truwo.cars`. Trailing slashes stripped. The `extra` path lets EAS builds override without a rebuild.

### Feature modules ([src/features/](src/features/))
Grouped by domain, not by layer: `auth/`, `buyer/`, `seller/`, `workspace/`. Each owns its API calls, hooks (e.g. `useBuyerThread`, `useSellerThread`), and types. The **seller** feature is the richest — `conversation.ts`, `concierge-context.ts`, `shots.ts`, `listings.ts` — reflecting the AI concierge / guided inspection flow. Workspace holds the buyer's persistent shortlist + recently-viewed in AsyncStorage ([src/features/workspace/local-state.ts](src/features/workspace/local-state.ts)).

### Theme & path alias
`@/*` maps to `src/*` (see [tsconfig.json](tsconfig.json)). Theme tokens live in [src/theme/](src/theme/) (`colors`, `spacing`, `typography`) — import from `@/theme`, don't hardcode.

### Permissions
Camera, photo library, and microphone are declared in [app.json](app.json) for both iOS and Android — the app does guided inspection photo capture and voice concierge flows.

## Porting context
Many files reference "ported from web src/...". When adding a feature that exists in the web app, preserve the existing module boundaries and API contracts rather than redesigning — the two codebases are intentionally kept parallel.
