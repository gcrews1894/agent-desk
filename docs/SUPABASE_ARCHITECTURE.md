# Agent Desk — Supabase Schema & Architecture

Handoff doc for the backend and runtime. Single-user (you), magic-link auth, Supabase Postgres + Realtime + pg_cron + Edge Functions.

If your scaffold already has tables, prefer to **add the columns / policies / channels described here** rather than rewriting. The schema is intentionally minimal — extend, don't replace.

---

## 1. Architecture at a glance

```
┌────────────────────────┐         ┌─────────────────────────┐
│ Next.js (Vercel)       │         │ Supabase                │
│  ├ App Router pages    │ ◀─────▶ │  ├ Postgres (schema)    │
│  ├ Route handlers      │         │  ├ Auth (magic link)    │
│  │  └ /api/agents/*    │         │  ├ Storage (artifacts)  │
│  └ Server actions      │         │  ├ Realtime (channels)  │
│                        │         │  └ pg_cron + Edge Fns   │
└──────────┬─────────────┘         └────────────┬────────────┘
           │ supabase-js                        │
           │                                    ▼
           │                        ┌────────────────────────┐
           │                        │ Edge Function:         │
           │                        │  cron-tick             │
           │                        │  → enqueue task_runs   │
           │                        └────────────┬───────────┘
           │                                     │
           ▼                                     ▼
┌────────────────────────┐         ┌─────────────────────────┐
│ Agent Worker (Node)    │ ◀─────▶ │ Postgres (task_runs)    │
│  Claude Agent SDK      │  poll   │   + run_events          │
│  ├ tools/ (plugins)    │  +RT    │                         │
│  └ writes run_events   │         │                         │
│ Hosted: Railway/Fly    │         │                         │
└──────────┬─────────────┘         └─────────────────────────┘
           │
           ▼
   Anthropic API
```

**Two execution paths, by design:**

1. **Server action / route handler** — short, one-shot Anthropic API calls (e.g. "summarize this", agent chat replies). Runs inside Next.js. ≤ 30s.
2. **Worker process** — long-running agent loops with tools. Polls `task_runs` for `queued` rows, claims one, streams `run_events` back. This is the Claude Agent SDK path. Hosted separately (Railway / Fly / Render).

The frontend never talks to the worker directly — it reads from Postgres + Realtime.

---

## 2. Database schema

All tables live in the `public` schema. Single-user, but every row carries `owner_id` for forward-compat.

```sql
-- ─── Extensions ──────────────────────────────────────────────────────────
create extension if not exists "uuid-ossp";
create extension if not exists "pg_cron";
create extension if not exists "vector";   -- for agent memory

-- ─── agents ──────────────────────────────────────────────────────────────
create table agents (
  id              uuid primary key default uuid_generate_v4(),
  owner_id        uuid not null references auth.users(id) on delete cascade,
  name            text not null,
  role            text,                                  -- "Research lead"
  color           text not null default '#10b981',       -- avatar tint
  model           text not null default 'claude-sonnet-4-5',
  system_prompt   text not null default '',
  status          text not null default 'idle'
                  check (status in ('running','idle','blocked','error','paused')),
  -- live telemetry, updated by the worker
  load_pct        smallint not null default 0,
  mem_mb          integer not null default 0,
  total_runs      integer not null default 0,
  -- which plugin ids this agent may invoke
  plugin_perms    text[] not null default '{}',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ─── tasks ───────────────────────────────────────────────────────────────
create table tasks (
  id              text primary key,                      -- 'T-149' (human-readable)
  owner_id        uuid not null references auth.users(id) on delete cascade,
  title           text not null,
  description     text,
  status          text not null default 'backlog'
                  check (status in ('backlog','in_progress','review','done')),
  priority        text not null default 'med'
                  check (priority in ('low','med','high')),
  agent_id        uuid references agents(id) on delete set null,
  progress        smallint not null default 0,
  last_log_line   text,                                  -- denormalized; updated by worker
  plugins_used    text[] not null default '{}',
  position        integer not null default 0,            -- in-column ordering
  due_at          timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ─── task_runs ───────────────────────────────────────────────────────────
-- One row per execution attempt of a task. Workers claim these.
create table task_runs (
  id              uuid primary key default uuid_generate_v4(),
  task_id         text not null references tasks(id) on delete cascade,
  agent_id        uuid not null references agents(id),
  status          text not null default 'queued'
                  check (status in ('queued','claimed','running','completed','failed','cancelled')),
  worker_id       text,                                  -- which worker holds the lease
  claimed_at      timestamptz,
  started_at      timestamptz,
  finished_at     timestamptz,
  result          jsonb,                                 -- final assistant message + summary
  error           text,
  tokens_in       integer not null default 0,
  tokens_out      integer not null default 0,
  created_at      timestamptz not null default now()
);
create index task_runs_status_idx on task_runs(status, created_at) where status in ('queued','claimed');

-- ─── run_events ──────────────────────────────────────────────────────────
-- Append-only event stream from the worker. This is what the activity feed reads.
create table run_events (
  id              bigserial primary key,
  run_id          uuid not null references task_runs(id) on delete cascade,
  task_id         text not null references tasks(id) on delete cascade,
  agent_id        uuid not null references agents(id),
  level           text not null check (level in ('info','tool','warn','error')),
  tool            text,                                  -- e.g. 'github.diff'
  message         text not null,
  payload         jsonb,                                 -- raw tool args/result, optional
  ts              timestamptz not null default now()
);
create index run_events_task_idx on run_events(task_id, ts desc);
create index run_events_agent_idx on run_events(agent_id, ts desc);

-- ─── chat sessions (agent chat surface) ──────────────────────────────────
create table chat_sessions (
  id              uuid primary key default uuid_generate_v4(),
  owner_id        uuid not null references auth.users(id) on delete cascade,
  agent_id        uuid not null references agents(id) on delete cascade,
  title           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table chat_messages (
  id              bigserial primary key,
  session_id      uuid not null references chat_sessions(id) on delete cascade,
  role            text not null check (role in ('user','assistant','tool','system')),
  content         text not null,
  tool_name       text,
  tool_payload    jsonb,
  ts              timestamptz not null default now()
);
create index chat_messages_session_idx on chat_messages(session_id, ts);

-- ─── schedules (cron) ────────────────────────────────────────────────────
create table schedules (
  id              uuid primary key default uuid_generate_v4(),
  owner_id        uuid not null references auth.users(id) on delete cascade,
  agent_id        uuid not null references agents(id) on delete cascade,
  name            text not null,
  cron            text not null,                          -- '0 9 * * 1-5'
  prompt          text not null,                          -- what to ask the agent
  enabled         boolean not null default true,
  last_run_at     timestamptz,
  last_run_ok     boolean,
  next_run_at     timestamptz,                            -- denormalized; computed on save
  created_at      timestamptz not null default now()
);

-- ─── plugins / connections ───────────────────────────────────────────────
-- One row per (owner, plugin_kind). Holds OAuth tokens + scopes.
create table plugin_connections (
  id              uuid primary key default uuid_generate_v4(),
  owner_id        uuid not null references auth.users(id) on delete cascade,
  kind            text not null,                          -- 'github','gcal','slack','linear','notion','gmail'
  status          text not null default 'connected',      -- 'connected','expired','revoked'
  account_label   text,                                   -- user-visible
  scopes          text[] not null default '{}',
  -- store encrypted via Supabase Vault; never expose via PostgREST
  access_token    text,
  refresh_token   text,
  expires_at      timestamptz,
  last_event_at   timestamptz,
  events_24h      integer not null default 0,             -- denormalized counter
  created_at      timestamptz not null default now(),
  unique(owner_id, kind)
);

-- ─── agent memory (vector) ───────────────────────────────────────────────
create table agent_memory (
  id              uuid primary key default uuid_generate_v4(),
  agent_id        uuid not null references agents(id) on delete cascade,
  source          text,                                   -- 'task:T-145','file:/notes/x.md','web:url'
  content         text not null,
  embedding       vector(1536),
  ts              timestamptz not null default now()
);
create index agent_memory_idx on agent_memory using ivfflat (embedding vector_cosine_ops);
```

---

## 3. RLS policies

Enable RLS on every table. Single-user, but write the policy correctly so multi-user is a config flip later.

```sql
alter table agents              enable row level security;
alter table tasks               enable row level security;
alter table task_runs           enable row level security;
alter table run_events          enable row level security;
alter table chat_sessions       enable row level security;
alter table chat_messages       enable row level security;
alter table schedules           enable row level security;
alter table plugin_connections  enable row level security;
alter table agent_memory        enable row level security;

-- Owner-only on every table that has owner_id directly:
create policy "owner_rw_agents" on agents
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Same shape for: tasks, schedules, plugin_connections, chat_sessions.

-- For child tables (task_runs, run_events, chat_messages, agent_memory),
-- gate by parent owner:
create policy "owner_rw_task_runs" on task_runs
  for all using (
    exists (select 1 from tasks t where t.id = task_runs.task_id and t.owner_id = auth.uid())
  ) with check (
    exists (select 1 from tasks t where t.id = task_runs.task_id and t.owner_id = auth.uid())
  );

-- Workers connect with the service role, which bypasses RLS.
```

`plugin_connections.access_token` and `refresh_token` should be **stored encrypted** via Supabase Vault, OR live in a `private` schema that PostgREST can't see and only the service role reads.

---

## 4. Realtime channels

The frontend subscribes to a small, fixed set of channels:

| Channel               | Source            | Used by                       |
|-----------------------|-------------------|-------------------------------|
| `realtime:agents`     | `agents` table    | Sidebar status, dashboard roster |
| `realtime:tasks`      | `tasks` table     | Kanban board                  |
| `realtime:run_events` | `run_events` insert | Live activity feed, task drawer activity, agent chat tool cards |
| `realtime:chat_messages` | `chat_messages` insert (filtered by session_id) | Agent chat surface |

Enable replication (`alter publication supabase_realtime add table …`) for: `agents`, `tasks`, `run_events`, `chat_messages`.

The **activity feed throttles** client-side: collect events into a 250ms buffer and flush as a batch — Realtime can fire dozens of events per second from a chatty agent.

---

## 5. Worker contract

The worker process is a long-running Node app (host on Railway / Fly / Render). One process is fine for v0.1.

**Loop:**

```ts
while (true) {
  const run = await claimNextRun();          // SELECT … FOR UPDATE SKIP LOCKED
  if (!run) { await sleep(1000); continue; }
  await runAgent(run);                       // streams run_events as it goes
}
```

**Claim query (atomic):**

```sql
update task_runs
set status = 'claimed', worker_id = $1, claimed_at = now()
where id = (
  select id from task_runs
  where status = 'queued'
  order by created_at
  limit 1
  for update skip locked
)
returning *;
```

**Inside `runAgent(run)`:**

1. Load the agent row → `system_prompt`, `model`, `plugin_perms`.
2. Build the tool list from `plugin_perms` ∩ enabled `plugin_connections`.
3. Open Claude Agent SDK session.
4. On each tool call → insert a `run_events` row with `level='tool'`, `tool=...`, `payload=...`.
5. On assistant turn end → update `tasks.last_log_line` and `tasks.progress`.
6. On terminal turn → update `task_runs.status='completed'`, `result=...`, set `tasks.status='review'` (or `done` if auto-approve).

**Heartbeat:** `update task_runs set claimed_at = now() where id = $1` every 30s. A run with `status='claimed'` and `claimed_at < now() - interval '2 min'` is reaped and re-queued.

---

## 6. Cron / schedules

Use Supabase **pg_cron** to drive a single Edge Function `cron-tick` every minute. Don't try to run agent code inside pg_cron — it's the wrong execution model.

```sql
select cron.schedule(
  'agent-desk-tick',
  '* * * * *',
  $$ select net.http_post(
       url := 'https://<project>.functions.supabase.co/cron-tick',
       headers := '{"Authorization":"Bearer <CRON_SECRET>"}'::jsonb
     ); $$
);
```

`cron-tick` (Edge Function):

1. Select all `schedules` where `enabled = true and next_run_at <= now()`.
2. For each, insert a `tasks` row (status `backlog`) + a `task_runs` row (status `queued`) with the schedule's `prompt`.
3. Update `last_run_at = now()`, `next_run_at = next_match(cron, now())`.

The worker picks up the queued run on its next loop tick.

---

## 7. Plugin system

Plugins are **server-side adapters** the worker exposes as Claude tools. The frontend only sees their connection state.

**File layout (worker):**

```
worker/
  src/
    plugins/
      index.ts          // registry + permission filter
      github.ts
      gcal.ts
      slack.ts
      ...
    runner.ts
    db.ts
```

**Each plugin exports:**

```ts
export const githubPlugin = {
  kind: 'github',
  brand: { name: 'GitHub', icon: 'github' },
  oauth: {
    authorizeUrl: 'https://github.com/login/oauth/authorize',
    scopes: ['repo', 'read:org', 'write:issues'],
    exchange: async (code) => { /* … */ },
  },
  tools: (conn: PluginConnection) => [
    {
      name: 'github.diff',
      description: 'Fetch the diff for a pull request.',
      input_schema: { /* JSON schema */ },
      run: async (args, ctx) => { /* call GitHub API; ctx.emit() to write run_events */ },
    },
    // …
  ],
};
```

The runner builds the per-agent tool list as:

```ts
const tools = agents.plugin_perms
  .map(kind => connections.find(c => c.kind === kind && c.status === 'connected'))
  .filter(Boolean)
  .flatMap(conn => registry[conn.kind].tools(conn));
```

**MVP plugins to ship:** `github`, `gcal`. Others (`slack`, `linear`, `notion`, `gmail`, `fs`, `web`) are stubbed in the UI as "available" until implemented.

---

## 8. API surface (Next.js)

```
POST   /api/agents                         create agent
PATCH  /api/agents/[id]                    update / pause / resume
DELETE /api/agents/[id]

POST   /api/tasks                          create task (optionally enqueues a run)
PATCH  /api/tasks/[id]                     move column, reassign, edit
POST   /api/tasks/[id]/run                 enqueue a new task_run

GET    /api/chat/[sessionId]/messages      paginated history
POST   /api/chat/[sessionId]/messages      user turn → triggers assistant reply
                                           (uses Anthropic API directly, NOT the worker)

POST   /api/plugins/[kind]/connect         starts OAuth flow → redirect
GET    /api/plugins/[kind]/callback        OAuth return → store tokens
DELETE /api/plugins/[kind]                 disconnect

POST   /api/schedules                      create / update / delete
```

For mutations, prefer **server actions** over route handlers when the call is from the same Next.js page — they're simpler and get RSC for free. Use route handlers only for OAuth callbacks and webhook receivers.

---

## 9. Auth

Supabase magic-link, single allowed email (yours).

In `middleware.ts`, gate every route except `/auth/*` and `/api/plugins/*/callback`. Use `@supabase/ssr` for cookie-based session.

**Hard-allowlist your email** at the policy level:

```sql
create policy "only_owner" on agents
  for all using (
    auth.uid() = owner_id
    and (auth.jwt() ->> 'email') = '<your-email>'
  ) with check (
    auth.uid() = owner_id
    and (auth.jwt() ->> 'email') = '<your-email>'
  );
```

(Cheap, effective single-user lock without a separate users table.)

---

## 10. Environment variables

```
# Next.js (.env.local)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
CRON_SECRET=

# OAuth apps
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Worker (.env)
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
WORKER_ID=worker-1
```

---

## 11. Repo layout

```
agent-desk/
├── app/                          # Next.js
│   ├── (app)/                    # authed routes
│   │   ├── page.tsx              # dashboard
│   │   ├── tasks/
│   │   ├── agents/
│   │   ├── activity/
│   │   ├── schedules/
│   │   ├── plugins/
│   │   └── settings/
│   ├── api/
│   └── auth/
├── components/
│   ├── ui/                       # shadcn primitives + customs (Status, PluginChip, …)
│   ├── kanban/
│   ├── activity/
│   └── chat/
├── lib/
│   ├── supabase/                 # browser + server clients
│   ├── realtime/                 # channel helpers
│   └── plugins/                  # client-side plugin metadata (icons, brand)
├── supabase/
│   ├── migrations/               # SQL files, in order
│   └── functions/
│       └── cron-tick/index.ts
├── worker/
│   ├── src/
│   │   ├── runner.ts
│   │   ├── plugins/
│   │   └── index.ts
│   └── package.json              # separate package
├── docs/
│   ├── UI_DESIGN_SYSTEM.md       # ← you're reading the sibling
│   └── SUPABASE_ARCHITECTURE.md
└── package.json
```

The worker is a **separate package** so it can deploy independently and not pull Next.js into its bundle.

---

## 12. MVP cut

Ship in this order. Don't expand scope until each step is solid.

1. **Schema + RLS + magic-link auth.** Single empty dashboard page that renders "logged in as you".
2. **Agents CRUD** — gallery + create dialog. No runtime yet; agents are just rows.
3. **Tasks CRUD + kanban board.** Drag between columns updates `tasks.status`.
4. **Worker skeleton** — claims runs, writes a stubbed event sequence, marks complete. Tasks visibly progress on the board.
5. **Activity feed** — realtime subscription to `run_events`. The dashboard hero panel.
6. **Agent chat** — uses Anthropic API directly, no tools. Feels good immediately.
7. **First plugin: GitHub.** OAuth → connection row → worker exposes `github.diff` and `github.review`. Wire one real task end-to-end ("review PR #N").
8. **Schedules + cron-tick.** Daily briefing as the dogfood schedule.
9. **Second plugin: Google Calendar.**
10. **Polish:** memory (vector), settings page, error / retry surfaces.

---

## 13. Things to NOT add yet

- Multi-tenant
- Billing / quotas (rely on Anthropic dashboard for now)
- A separate notification service
- Custom auth (use Supabase magic link, full stop)
- A websocket gateway between worker and frontend (Realtime is enough)
- Agent-to-agent messaging (defer until a single agent loop is rock solid)
