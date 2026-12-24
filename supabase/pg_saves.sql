-- Uma linha por usuário com o estado do planejador.
create table if not exists public.pg_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.pg_saves enable row level security;
create policy "ler o próprio" on public.pg_saves for select using (auth.uid() = user_id);
create policy "criar o próprio" on public.pg_saves for insert with check (auth.uid() = user_id);
create policy "atualizar o próprio" on public.pg_saves for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "apagar o próprio" on public.pg_saves for delete using (auth.uid() = user_id);
