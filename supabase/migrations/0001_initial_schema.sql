-- VOXEN LIVE initial schema. Apply in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 24),
  display_name text,
  avatar_url text,
  bio text not null default '' check (char_length(bio) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followed_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  check (follower_id <> followed_id)
);

create table if not exists public.streams (
  id uuid primary key default gen_random_uuid(),
  streamer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 120),
  category text not null default 'Other',
  ingest_type text not null default 'rtmp' check (ingest_type in ('rtmp','webrtc')),
  status text not null default 'offline' check (status in ('offline','live','ended')),
  playback_url text,
  thumbnail_url text,
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists streams_status_started_idx on public.streams(status, started_at desc);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  stream_id uuid not null references public.streams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_stream_created_idx on public.chat_messages(stream_id, created_at desc);

create table if not exists public.gifts (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  coin_price integer not null check (coin_price > 0),
  image_url text,
  active boolean not null default true
);

create table if not exists public.gift_events (
  id uuid primary key default gen_random_uuid(),
  stream_id uuid not null references public.streams(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  receiver_id uuid not null references public.profiles(id),
  gift_id uuid not null references public.gifts(id),
  quantity integer not null default 1 check (quantity between 1 and 100),
  created_at timestamptz not null default now()
);

create table if not exists public.user_wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  coin_balance bigint not null default 0 check (coin_balance >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount bigint not null,
  reason text not null,
  reference_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.stream_moderators (
  stream_id uuid not null references public.streams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(stream_id,user_id)
);

-- Create a profile and empty wallet whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare requested_username text;
begin
  requested_username := coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1));
  requested_username := regexp_replace(lower(requested_username), '[^a-z0-9_]', '', 'g');
  if char_length(requested_username) < 3 then requested_username := 'player_' || substr(new.id::text,1,8); end if;
  if exists(select 1 from public.profiles where username=requested_username) then
    requested_username := requested_username || '_' || substr(new.id::text,1,5);
  end if;
  insert into public.profiles(id,username,display_name) values(new.id,requested_username,requested_username);
  insert into public.user_wallets(user_id) values(new.id);
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.streams enable row level security;
alter table public.chat_messages enable row level security;
alter table public.gifts enable row level security;
alter table public.gift_events enable row level security;
alter table public.user_wallets enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.stream_moderators enable row level security;

create policy "Profiles are publicly readable" on public.profiles for select using (true);
create policy "Users update their own profile" on public.profiles for update using (auth.uid()=id) with check (auth.uid()=id);
create policy "Follows are publicly readable" on public.follows for select using (true);
create policy "Users follow as themselves" on public.follows for insert with check (auth.uid()=follower_id);
create policy "Users unfollow as themselves" on public.follows for delete using (auth.uid()=follower_id);
create policy "Live streams are publicly readable" on public.streams for select using (status='live' or auth.uid()=streamer_id);
create policy "Creators manage their streams" on public.streams for all using (auth.uid()=streamer_id) with check (auth.uid()=streamer_id);
create policy "Chat is readable" on public.chat_messages for select using (true);
create policy "Signed-in users send as themselves" on public.chat_messages for insert with check (auth.uid()=user_id);
create policy "Active gifts are readable" on public.gifts for select using (active=true);
create policy "Gift events are readable" on public.gift_events for select using (true);
create policy "Users read own wallet" on public.user_wallets for select using (auth.uid()=user_id);
create policy "Users read own transactions" on public.wallet_transactions for select using (auth.uid()=user_id);
create policy "Users read own moderator grants" on public.stream_moderators for select using (auth.uid()=user_id);

-- IMPORTANT: wallet_transactions and gift_events have no client insert policy.
-- Coin spending/crediting and gift sends must be implemented through trusted server-side
-- RPC/Edge Functions with idempotency and balance checks. Never expose service_role keys.
