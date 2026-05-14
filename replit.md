# GlamBook — Salon Booking App

A full-stack salon booking app for iOS and Android with two roles: customers and salon owners.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/mobile run dev` — run the Expo mobile app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string (auto-provisioned)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Mobile: Expo (React Native) with expo-router
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Auth: JWT (bcryptjs + jsonwebtoken), stored in AsyncStorage
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source-of-truth API contract
- `lib/db/src/schema/` — DB schema (users, services, appointments, notifications)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/middlewares/auth.ts` — JWT middleware
- `artifacts/mobile/app/` — Expo Router screens
- `artifacts/mobile/contexts/AuthContext.tsx` — auth state provider
- `artifacts/mobile/constants/colors.ts` — design tokens (rose/pink palette)

## Architecture decisions

- JWT auth stored in AsyncStorage; token getter registered globally via `setAuthTokenGetter`
- Role-based navigation: users go to `(user-tabs)`, owners go to `(owner-tabs)` from the root index
- Owner gets a notification row in the DB every time a user books or cancels
- Payment is recorded as either "app" or "cash" after service completion
- Services are owned by a specific owner; appointment is linked to that owner automatically on booking

## Product

- **Customers**: Browse salon services by category, book appointments with date/time selection, cancel bookings, pay via app or cash after service
- **Owners**: Dashboard with booking stats + live notifications, manage all bookings (confirm/complete/cancel), manage services (add/edit/delete), profile with revenue summary

## User preferences

_Populate as you build._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- Always run `pnpm --filter @workspace/db run push` after changing DB schema
- JWT_SECRET defaults to a hardcoded value; set `JWT_SECRET` env var in production

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
