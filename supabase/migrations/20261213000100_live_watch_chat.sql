-- VOXEN LIVE: real stream playback metadata and authenticated live chat.
alter table public.streams add column if not exists playback_url text;

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  stream_id uuid not null references public.streams(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_stream_created_idx
  on public.chat_messages(stream_id, created_at desc);

alter table public.chat_messages enable row level security;

grant select on public.chat_messages to anon, authenticated;
grant insert, delete on public.chat_messages to authenticated;

drop policy if exists "Live chat is publicly readable" on public.chat_messages;
create policy "Live chat is publicly readable"
  on public.chat_messages for select using (true);

drop policy if exists "Authenticated users send their own chat messages" on public.chat_messages;
create policy "Authenticated users send their own chat messages"
  on public.chat_messages for insert
  to authenticated
  with check (auth.uid() = sender_id);

drop policy if exists "Users or stream owners delete chat messages" on public.chat_messages;
create policy "Users or stream owners delete chat messages"
  on public.chat_messages for delete
  to authenticated
  using (
    auth.uid() = sender_id
    or exists (
      select 1 from public.streams s
      where s.id = stream_id and s.streamer_id = auth.uid()
    )
  );

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
end $$;
