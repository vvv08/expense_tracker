# CLAUDE.md

Expense tracker web app (basic version of a larger vacation tracker). Keep it simple: build only what is asked, ask before adding features or libraries.

## Stack

Next.js (App Router) · TypeScript (strict) · Supabase (PostgreSQL database, Auth, Row Level Security) · Tailwind CSS + shadcn/ui · React Hook Form + Zod · Vitest + React Testing Library · Playwright · pnpm · deployed on Vercel

## Current scope

- Sign up, log in, log out (email + password)
- Add, edit, delete an expense: amount, category, date, optional note
- List expenses (newest first) with a total; filter by month and category
- Currency: Indian Rupee (INR, ₹) only for now

<!-- Update this list as features are added or the scope changes -->

## Commands

- `pnpm dev`: run locally
- `pnpm lint` · `pnpm typecheck` · `pnpm test` · `pnpm test:e2e` · `pnpm format` (Prettier)
- `pnpm db:types`: regenerate `src/types/database.ts` after a migration (needs `SUPABASE_PROJECT_ID` in the shell and a one-time `pnpm supabase login`)
- `pnpm dlx shadcn@latest add <component>`: add a shadcn/ui component

## Folder layout

- `src/app/`: routes only, keep pages thin
- `src/features/<feature>/`: a feature's components, `actions.ts`, `queries.ts`, `schemas.ts`
- `src/components/ui/`: shadcn/ui components · `src/components/shared/`: used by 2+ features
- `src/lib/`: helpers; `src/lib/supabase/` is the only place Supabase clients are created
- `supabase/migrations/`: every database change, as a new SQL migration
- Tests sit next to the file they test (`expense-form.tsx` → `expense-form.test.tsx`); end-to-end tests in `e2e/`

## Rules

- Search before writing: reuse existing components, helpers and schemas. No duplicate logic.
- Server Components by default; `"use client"` only when interactivity needs it.
- All writes go through Server Actions validated with a Zod schema shared with the form.
- Every table has Row Level Security: a user sees and changes only their own rows.
- Store money as integer paise (₹1 = 100 paise), never floats. Store dates in UTC, show in local time.
- Generate database types with the Supabase CLI (Command Line Interface); never hand-write them.
- Naming: files `kebab-case`, components `PascalCase`, variables `camelCase`, database `snake_case`.
- No secrets in code. Add every new environment variable name to `.env.example`.
- Every feature ships with tests. Lint, typecheck and tests pass before each commit.
- Git: one branch per feature, Conventional Commits (`feat:`, `fix:`, `test:`, `chore:`).

## Keeping this file useful

- Update it when a decision, command or gotcha would help a future session. Edit lines in place; don't append history.
- Keep it under ~80 lines. Longer detail goes in code comments or a `docs/` file.

## Decisions and gotchas

<!-- Short bullets; replace outdated ones -->

- Supabase "Confirm email" is off (no email verification for now).
- Node ≥ 22.22 (`.nvmrc` pins 26, installed via Homebrew); older 22.x crashes Vitest via jsdom/undici.
- Next.js 16: read `node_modules/next/dist/docs/` before using Next APIs (see `AGENTS.md`). Cache Components is on.
- No Docker, no local Supabase stack, CLI not linked. Migrations deploy through Supabase's GitHub integration: merging to `main` applies new files in `supabase/migrations/` to the hosted project. Never change the schema in the dashboard.
- shadcn/ui uses the `base-nova` style (Base UI primitives) and the `cn` package for class merging (`@/lib/utils`).
