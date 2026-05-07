-- Agent Desk: initial schema
-- Single-user MVP. Owner scoping via auth.uid(). Realtime on tasks + agent_runs + run_events.

create extension if not exists "uuid-ossp";
create extension if not exists vector;

-- ---------- profiles ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  display_name text,
  avatar_url text,
  created_at timestamptz default now()
);

-- ---------- agents ----------
create type public.agent_status as enum ('active', 'paused', 'archived');

create table public.agents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  avatar_url text,
  description text,
  system_prompt text not null default '',
  model text not null default 'claude-sonnet-4-6',
  temperature real default 1,
  max_tokens int default 8192,
  allowed_tools text[] default '{}',
  allowed_plugins text[] default '{}',
  daily_usd_cap numeric(10, 2) default 10.00,
  status public.agent_status default 'active',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index agents_owner_idx on public.agents (owner_id);

-- ---------- agent memories ----------
create table public.agent_memories (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents(id) on delete cascade,
  kind text not null check (kind in ('note', 'fact', 'preference')),
  content text not null,
  embedding vector(1024),
  source_run_id uuid,
  created_at timestamptz default now()
);
create index agent_memories_agent_idx on public.agent_memories (agent_id);
create index agent_memories_embedding_idx
  on public.agent_memories using hnsw (embedding vector_cosine_ops);

-- ---------- knowledge ----------
create table public.knowledge_docs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  agent_id uuid references public.agents(id) on delete cascade,
  title text not null,
  source_url text,
  storage_path text,
  created_at timestamptz default now()
);

create table public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  doc_id uuid not null references public.knowledge_docs(id) on delete cascade,
  chunk_index int not null,
  content text not null,
  embedding vector(1024),
  created_at timestamptz default now()
);
create index knowledge_chunks_doc_idx on public.knowledge_chunks (doc_id);
create index knowledge_chunks_embedding_idx
  on public.knowledge_chunks using hnsw (embedding vector_cosine_ops);

-- ---------- projects / boards / columns / tasks ----------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  color text default '#7c3aed',
  icon text,
  created_at timestamptz default now()
);
create index projects_owner_idx on public.projects (owner_id);

create table public.boards (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  name text not null default 'Main',
  position int default 0,
  created_at timestamptz default now()
);
create index boards_project_idx on public.boards (project_id);

create table public.columns (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  name text not null,
  position int not null,
  wip_limit int,
  created_at timestamptz default now()
);
create index columns_board_idx on public.columns (board_id);

create type public.task_priority as enum ('low', 'medium', 'high', 'urgent');

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  column_id uuid not null references public.columns(id) on delete cascade,
  title text not null,
  description text,
  priority public.task_priority default 'medium',
  position int not null default 0,
  assignee_agent_id uuid references public.agents(id) on delete set null,
  due_at timestamptz,
  labels text[] default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index tasks_project_idx on public.tasks (project_id);
create index tasks_column_idx on public.tasks (column_id, position);

create table public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  author_kind text not null check (author_kind in ('user', 'agent')),
  user_id uuid references public.profiles(id),
  agent_id uuid references public.agents(id),
  body text not null,
  created_at timestamptz default now()
);
create index task_comments_task_idx on public.task_comments (task_id, created_at);

-- ---------- agent runs ----------
create type public.run_status as enum (
  'queued', 'running', 'succeeded', 'failed', 'cancelled'
);
create type public.run_trigger as enum ('manual', 'cron', 'plugin', 'chat');

create table public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  agent_id uuid not null references public.agents(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  trigger public.run_trigger not null default 'manual',
  status public.run_status not null default 'queued',
  input jsonb,
  result_summary text,
  cost_usd numeric(10, 4) default 0,
  tokens_in int default 0,
  tokens_out int default 0,
  inngest_run_id text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz default now()
);
create index agent_runs_agent_idx on public.agent_runs (agent_id, created_at desc);
create index agent_runs_task_idx on public.agent_runs (task_id);
create index agent_runs_owner_idx on public.agent_runs (owner_id, created_at desc);
create index agent_runs_status_idx on public.agent_runs (status);

create table public.run_events (
  id bigserial primary key,
  run_id uuid not null references public.agent_runs(id) on delete cascade,
  ts timestamptz default now(),
  type text not null,
  payload jsonb
);
create index run_events_run_idx on public.run_events (run_id, ts);

-- ---------- chat ----------
create table public.chat_threads (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  agent_id uuid not null references public.agents(id) on delete cascade,
  title text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index chat_threads_agent_idx on public.chat_threads (agent_id, updated_at desc);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.chat_threads(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system', 'tool')),
  content text,
  tool_calls jsonb,
  created_at timestamptz default now()
);
create index chat_messages_thread_idx on public.chat_messages (thread_id, created_at);

-- ---------- cron jobs ----------
create table public.cron_jobs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  agent_id uuid not null references public.agents(id) on delete cascade,
  name text not null,
  task_template jsonb not null,
  schedule text not null,
  enabled boolean default true,
  last_run_at timestamptz,
  next_run_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index cron_jobs_owner_idx on public.cron_jobs (owner_id);

-- ---------- plugins ----------
create table public.plugin_connections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
  external_account text,
  credentials jsonb not null,
  scopes text[] default '{}',
  status text default 'active',
  installed_at timestamptz default now(),
  unique (owner_id, provider, external_account)
);

create table public.plugin_events (
  id bigserial primary key,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
  event_type text not null,
  payload jsonb,
  processed_at timestamptz,
  created_at timestamptz default now()
);
create index plugin_events_owner_idx on public.plugin_events (owner_id, created_at desc);

-- ---------- audit ----------
create table public.audit_log (
  id bigserial primary key,
  actor_id uuid references public.profiles(id),
  action text not null,
  entity text not null,
  entity_id uuid,
  diff jsonb,
  ts timestamptz default now()
);
create index audit_log_actor_idx on public.audit_log (actor_id, ts desc);

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.agents enable row level security;
alter table public.agent_memories enable row level security;
alter table public.knowledge_docs enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.projects enable row level security;
alter table public.boards enable row level security;
alter table public.columns enable row level security;
alter table public.tasks enable row level security;
alter table public.task_comments enable row level security;
alter table public.agent_runs enable row level security;
alter table public.run_events enable row level security;
alter table public.chat_threads enable row level security;
alter table public.chat_messages enable row level security;
alter table public.cron_jobs enable row level security;
alter table public.plugin_connections enable row level security;
alter table public.plugin_events enable row level security;
alter table public.audit_log enable row level security;

create policy "profiles self"
  on public.profiles for all
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "agents owner"
  on public.agents for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "agent_memories via agent"
  on public.agent_memories for all
  using (
    exists (
      select 1 from public.agents a
      where a.id = agent_memories.agent_id and a.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.agents a
      where a.id = agent_memories.agent_id and a.owner_id = auth.uid()
    )
  );

create policy "knowledge_docs owner"
  on public.knowledge_docs for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "knowledge_chunks via doc"
  on public.knowledge_chunks for all
  using (
    exists (
      select 1 from public.knowledge_docs d
      where d.id = knowledge_chunks.doc_id and d.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.knowledge_docs d
      where d.id = knowledge_chunks.doc_id and d.owner_id = auth.uid()
    )
  );

create policy "projects owner"
  on public.projects for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "boards via project"
  on public.boards for all
  using (
    exists (
      select 1 from public.projects p
      where p.id = boards.project_id and p.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.projects p
      where p.id = boards.project_id and p.owner_id = auth.uid()
    )
  );

create policy "columns via board"
  on public.columns for all
  using (
    exists (
      select 1 from public.boards b
      join public.projects p on p.id = b.project_id
      where b.id = columns.board_id and p.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.boards b
      join public.projects p on p.id = b.project_id
      where b.id = columns.board_id and p.owner_id = auth.uid()
    )
  );

create policy "tasks via project"
  on public.tasks for all
  using (
    exists (
      select 1 from public.projects p
      where p.id = tasks.project_id and p.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.projects p
      where p.id = tasks.project_id and p.owner_id = auth.uid()
    )
  );

create policy "task_comments via task"
  on public.task_comments for all
  using (
    exists (
      select 1 from public.tasks t
      join public.projects p on p.id = t.project_id
      where t.id = task_comments.task_id and p.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.tasks t
      join public.projects p on p.id = t.project_id
      where t.id = task_comments.task_id and p.owner_id = auth.uid()
    )
  );

create policy "agent_runs owner"
  on public.agent_runs for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "run_events via run"
  on public.run_events for all
  using (
    exists (
      select 1 from public.agent_runs r
      where r.id = run_events.run_id and r.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.agent_runs r
      where r.id = run_events.run_id and r.owner_id = auth.uid()
    )
  );

create policy "chat_threads owner"
  on public.chat_threads for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "chat_messages via thread"
  on public.chat_messages for all
  using (
    exists (
      select 1 from public.chat_threads t
      where t.id = chat_messages.thread_id and t.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.chat_threads t
      where t.id = chat_messages.thread_id and t.owner_id = auth.uid()
    )
  );

create policy "cron_jobs owner"
  on public.cron_jobs for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "plugin_connections owner"
  on public.plugin_connections for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "plugin_events owner"
  on public.plugin_events for all
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy "audit_log owner"
  on public.audit_log for select
  using (actor_id = auth.uid());

-- ---------- updated_at triggers ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_agents_updated
  before update on public.agents
  for each row execute function public.set_updated_at();

create trigger trg_tasks_updated
  before update on public.tasks
  for each row execute function public.set_updated_at();

create trigger trg_chat_threads_updated
  before update on public.chat_threads
  for each row execute function public.set_updated_at();

create trigger trg_cron_jobs_updated
  before update on public.cron_jobs
  for each row execute function public.set_updated_at();

-- ---------- new user bootstrap ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  pid uuid;
  bid uuid;
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);

  insert into public.projects (owner_id, name, description, color)
  values (new.id, 'Inbox', 'Default project for ad-hoc tasks.', '#7c3aed')
  returning id into pid;

  insert into public.boards (project_id, name)
  values (pid, 'Main')
  returning id into bid;

  insert into public.columns (board_id, name, position) values
    (bid, 'Backlog', 0),
    (bid, 'In Progress', 1),
    (bid, 'Review', 2),
    (bid, 'Done', 3);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- realtime ----------
alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.agent_runs;
alter publication supabase_realtime add table public.run_events;

-- ---------- semantic search helpers ----------
create or replace function public.match_agent_memories(
  p_agent_id uuid,
  p_embedding vector(1024),
  p_match_count int default 8,
  p_min_similarity float default 0.5
) returns table (
  id uuid,
  kind text,
  content text,
  similarity float
)
language sql
stable
as $$
  select
    m.id,
    m.kind,
    m.content,
    1 - (m.embedding <=> p_embedding) as similarity
  from public.agent_memories m
  where m.agent_id = p_agent_id
    and m.embedding is not null
    and 1 - (m.embedding <=> p_embedding) >= p_min_similarity
  order by m.embedding <=> p_embedding
  limit p_match_count;
$$;
