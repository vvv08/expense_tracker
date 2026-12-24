# CLAUDE.md

Vacation tracker web app (friends, trips; expenses later inside trips). Mobile-first: phones, then tablets, then desktop. Keep it simple: build only what is asked, ask before adding features or libraries.

## Stack

Next.js (App Router) · TypeScript (strict) · Supabase (PostgreSQL database, Auth, Row Level Security) · Tailwind CSS + shadcn/ui · React Hook Form + Zod · Vitest + React Testing Library · Playwright · pnpm · deployed on Vercel

## Current scope

- Homepage → sign up (email, username, password, 10-digit phone) or log in (email + password); logout after 6 h inactivity
- Friends sections: Add friends (search: partial username, exact email/phone; `/friends`), Friends (Info, Remove), Request pending, Requests sent
- In-app notifications: request received, accepted, rejected (shown on page load, not live)
- Trips sections: Create trip, Ongoing (`/trips`), Participation pending, Trip requests, Completed. A trip: Overview, Participants, Trip actions. Trips: create (name + friends), trip requests (accept/reject), Participation pending → Ongoing (all answered) → Completed (creator); creator can cancel invites and delete non-completed trips
- Trip Expense (own nav level): Categories, Payment modes (any member, before completed), My expenses (add while ongoing: individual / group incl. payer / paid on behalf; delete own), Overall expense (shared report, balances, receiver records payments). INR (₹) only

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
- Every form is a `FormWizard` (`src/components/shared/`): one question per step, Step n of N, Back keeps answers, Next checks format then server (e.g. taken), Enter does nothing, Review step before submit (not on Log in).
- Areas with sub-sections use `SectionNav`: nested under the active item in the desktop sidebar via the `@sections` parallel route (mirror every new route there), and in a right-side `SectionsDrawer` (`SectionPageHeading`) on phones and tablets.
- Every table uses `PaginatedTable` and every list that can grow uses `PaginatedList` (or `usePagination` + `PaginationControls`): 10 / 20 / 50 rows (default 10, per list, resets on leave or refresh), Previous / Next with "1–10 of N", hidden at 10 or fewer, not in the URL.
- Every search uses `InstantSearch` (`src/components/shared/`): 2+ characters, 0.3 s pause, no Search button, never in the URL, cleared on refresh and when leaving the page. Exception: the expense wizard's participant filter narrows the on-screen list from 1 character.
- Server Components by default; `"use client"` only when interactivity needs it.
- All writes go through Server Actions validated with a Zod schema shared with the form.
- Every table has Row Level Security: a user sees and changes only their own rows.
- Store money as integer paise (₹1 = 100 paise), never floats. Store dates in UTC, show in local time.
- Generate database types with the Supabase CLI (Command Line Interface); never hand-write them.
- Naming: files `kebab-case`, components `PascalCase`, variables `camelCase`, database `snake_case`.
- No secrets in code. Add every new environment variable name to `.env.example`.
- Every feature ships with tests. Lint, typecheck and tests pass before each commit.
- Git: commit directly to `main` (no feature branches), Conventional Commits (`feat:`, `fix:`, `test:`, `chore:`).

## Keeping this file useful

- Update it when a decision, command or gotcha would help a future session. Edit lines in place; don't append history.
- Keep it under ~80 lines. Longer detail goes in code comments or a `docs/` file.

## Decisions and gotchas

<!-- Short bullets; replace outdated ones -->

- Supabase "Confirm email" is off (no email verification for now).
- Node ≥ 22.22 (`.nvmrc` pins 26, installed via Homebrew); older 22.x crashes Vitest via jsdom/undici.
- Next.js 16: read `node_modules/next/dist/docs/` before using Next APIs (see `AGENTS.md`). Cache Components is on.
- No Docker, no local Supabase stack, CLI not linked. Migrations deploy through Supabase's GitHub integration: merging to `main` applies new files in `supabase/migrations/` to the hosted project. Never change the schema in the dashboard.
- Expenses: "today" is India time (IST); another member's individual expenses are never visible to anyone else; balance = paid − share + payments sent − received; equal split, leftover paise to the first usernames alphabetically.
- Accepted friends can see each other's email and phone, only via the Info popup (`get_friend_info`).
- Profiles, requests and notifications are readable only by their owners. Other users' usernames come only from `security definer` RPCs in the migration, which never return email or phone. Writes go through those RPCs too.
- Inactivity logout: `src/proxy.ts` signs out when the 6 h `last_active` cookie is gone; `IdleLogout` handles open tabs.
- e2e tests run against the hosted Supabase project and create `e2e-…@example.com` accounts Supabase allows ~30 sign-ups per 5 min per IP: run specs in batches. Next keeps visited pages hidden in the DOM (Activity): in e2e use roles or `visibleText()`, not bare `getByText`.
- shadcn/ui uses the `base-nova` style (Base UI primitives) and the `cn` package for class merging (`@/lib/utils`).
