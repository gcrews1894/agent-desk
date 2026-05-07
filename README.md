# Agent Desk

Personal command center for Claude agents — kanban tasks, scheduled cron, plugin
integrations, and live agent activity. Single-user MVP.

## Stack

- **Frontend**: Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4 + shadcn/ui
- **Backend**: Supabase (Postgres, Auth, Realtime, pgvector, Storage)
- **Jobs**: Inngest (durable steps, retries)
- **Agents**: Anthropic SDK for chat, Claude Agent SDK for task runs
- **Embeddings**: Voyage AI (`voyage-3`, 1024 dim)
- **Hosting**: Vercel

## Phase 0 — what's here

- App scaffold with dark theme + shadcn primitives
- Supabase clients (browser, server, middleware) + auth-aware middleware
- Magic-link login with allowlist enforcement
- Protected route group `(app)` with sidebar shell and stub pages for
  Dashboard / Agents / Projects / Runs / Cron / Plugins / Settings
- Inngest client + sample `agent/run.requested` function + `/api/inngest` route
- Anthropic + Voyage SDK wrappers
- Plugin registry with GitHub and Google Calendar stubs
- Initial migration: profiles, agents (+ memories, knowledge), projects/boards/columns/tasks,
  agent_runs/run_events, chat, cron_jobs, plugin_connections, audit_log,
  RLS policies, realtime publications, and pgvector semantic search RPC
- CI: lint + typecheck + build

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Create a Supabase project**, then copy `.env.example` to `.env.local` and fill in:

   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ANTHROPIC_API_KEY`, `VOYAGE_API_KEY`
   - `AUTH_ALLOWED_EMAILS` — comma-separated list (only these can sign in)

3. **Apply migrations**

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```

   For local dev with the Supabase CLI:

   ```bash
   npx supabase start
   npx supabase db reset
   ```

4. **Run the app**

   ```bash
   npm run dev
   ```

   In another terminal, start Inngest's local dev server:

   ```bash
   npm run inngest:dev
   ```

5. Visit <http://localhost:3000>, sign in with your email magic link.

## Layout

```
src/
  app/
    (app)/                # protected route group
      dashboard/
      agents/
      projects/
      runs/
      cron/
      plugins/
      settings/
    auth/
      callback/route.ts   # magic-link exchange
      sign-out/route.ts
    api/
      inngest/route.ts    # Inngest serve handler
    login/                # public auth page
  components/
    ui/                   # shadcn primitives
    app-shell.tsx
    sidebar-nav.tsx
    page-header.tsx
  lib/
    supabase/             # browser, server, middleware clients
    anthropic/            # Anthropic SDK wrapper
    voyage/               # Voyage embeddings
    inngest/              # client + functions
    env.ts                # zod-validated env
    utils.ts
  middleware.ts           # auth + allowlist enforcement
  plugins/
    types.ts
    registry.ts
    github/
    gcal/

supabase/
  config.toml
  migrations/00000000000001_init.sql
  seed.sql
```

## Roadmap

- **Phase 1**: agent CRUD UI, project/kanban with dnd-kit, Realtime sync
- **Phase 2**: Claude Agent SDK runner inside Inngest, streaming run viewer,
  memory extraction + retrieval, chat
- **Phase 3**: cron scheduler, GitHub App plugin (issues ↔ tasks, agent tools)
- **Phase 4**: Google Calendar plugin, polish, mockup-driven theme pass
