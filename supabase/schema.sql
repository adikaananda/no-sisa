-- Skema sinkron cloud No Sisa.
-- Jalankan di Supabase: SQL Editor > New query > tempel > Run.
-- Setiap pengguna hanya bisa membaca dan menulis datanya sendiri (Row Level Security).

create table if not exists public.workspace_kv (
  user_id    uuid        not null references auth.users (id) on delete cascade,
  key        text        not null,
  value      jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.workspace_kv enable row level security;

drop policy if exists "baca data sendiri" on public.workspace_kv;
create policy "baca data sendiri" on public.workspace_kv
  for select using (auth.uid() = user_id);

drop policy if exists "tulis data sendiri" on public.workspace_kv;
create policy "tulis data sendiri" on public.workspace_kv
  for insert with check (auth.uid() = user_id);

drop policy if exists "ubah data sendiri" on public.workspace_kv;
create policy "ubah data sendiri" on public.workspace_kv
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "hapus data sendiri" on public.workspace_kv;
create policy "hapus data sendiri" on public.workspace_kv
  for delete using (auth.uid() = user_id);

create index if not exists workspace_kv_user_idx on public.workspace_kv (user_id);
