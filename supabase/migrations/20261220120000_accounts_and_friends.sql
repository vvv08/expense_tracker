-- Accounts, friend requests and notifications.
-- Tables are readable only by the rows' owners (RLS). Every write, and every
-- read of another user's username, goes through the security definer
-- functions below, which never return emails or phone numbers.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (username ~ '^[a-z0-9_]{3,20}$'),
  phone text not null check (phone ~ '^[0-9]{10}$'),
  created_at timestamptz not null default now()
);

create unique index profiles_username_key on public.profiles (lower(username));
create unique index profiles_phone_key on public.profiles (phone);

alter table public.profiles enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create table public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  receiver_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (sender_id <> receiver_id)
);

-- At most one row per pair of users, whichever direction it was sent in.
create unique index friend_requests_pair_key
  on public.friend_requests (least(sender_id, receiver_id), greatest(sender_id, receiver_id));
create index friend_requests_receiver_idx on public.friend_requests (receiver_id);

alter table public.friend_requests enable row level security;

create policy "Users can read requests they sent or received"
  on public.friend_requests for select
  to authenticated
  using ((select auth.uid()) in (sender_id, receiver_id));

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('request_received', 'request_accepted', 'request_rejected')),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

create policy "Users can read their own notifications"
  on public.notifications for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Sign-up
-- ---------------------------------------------------------------------------

-- Creates the profile in the same transaction as the auth user, so a taken
-- username or phone makes the whole sign-up fail.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, phone)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'username'),
    new.raw_user_meta_data ->> 'phone'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.check_signup_available(p_username text, p_phone text)
returns table (username_taken boolean, phone_taken boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (select 1 from public.profiles where lower(username) = lower(p_username)),
    exists (select 1 from public.profiles where phone = p_phone);
$$;

-- ---------------------------------------------------------------------------
-- Friends
-- ---------------------------------------------------------------------------

create function public.search_users(p_query text)
returns table (user_id uuid, username text, relationship text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_query text := btrim(p_query);
  v_pattern text;
begin
  if v_me is null then
    raise exception 'Not authenticated';
  end if;
  if v_query = '' then
    return;
  end if;

  v_pattern := '%' || replace(replace(replace(lower(v_query), '\', '\\'), '%', '\%'), '_', '\_') || '%';

  return query
  select
    p.id,
    p.username,
    case
      when fr.id is null then 'none'
      when fr.status = 'accepted' then 'friend'
      when fr.sender_id = v_me then 'request_sent'
      else 'request_received'
    end
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.friend_requests fr
    on least(fr.sender_id, fr.receiver_id) = least(v_me, p.id)
   and greatest(fr.sender_id, fr.receiver_id) = greatest(v_me, p.id)
  where p.id <> v_me
    and (
      p.username like v_pattern escape '\'
      or lower(u.email) = lower(v_query)
      or p.phone = v_query
    )
  order by p.username
  limit 20;
end;
$$;

create function public.get_friends_panel()
returns table (
  request_id uuid,
  user_id uuid,
  username text,
  status text,
  direction text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    fr.id,
    other.id,
    other.username,
    fr.status,
    case when fr.sender_id = auth.uid() then 'sent' else 'received' end,
    coalesce(fr.responded_at, fr.created_at)
  from public.friend_requests fr
  join public.profiles other
    on other.id = case when fr.sender_id = auth.uid() then fr.receiver_id else fr.sender_id end
  where auth.uid() in (fr.sender_id, fr.receiver_id)
  order by other.username;
$$;

create function public.send_friend_request(p_receiver_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'Not authenticated';
  end if;
  if p_receiver_id = v_me then
    raise exception 'You cannot send a request to yourself';
  end if;
  if not exists (select 1 from public.profiles where id = p_receiver_id) then
    raise exception 'User not found';
  end if;
  if exists (
    select 1 from public.friend_requests
    where least(sender_id, receiver_id) = least(v_me, p_receiver_id)
      and greatest(sender_id, receiver_id) = greatest(v_me, p_receiver_id)
  ) then
    raise exception 'A request or friendship already exists with this user';
  end if;

  insert into public.friend_requests (sender_id, receiver_id) values (v_me, p_receiver_id);
  insert into public.notifications (user_id, actor_id, type)
  values (p_receiver_id, v_me, 'request_received');
end;
$$;

create function public.respond_to_friend_request(p_request_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_sender uuid;
begin
  select sender_id into v_sender
  from public.friend_requests
  where id = p_request_id and receiver_id = v_me and status = 'pending'
  for update;

  if v_sender is null then
    raise exception 'Request not found';
  end if;

  if p_accept then
    update public.friend_requests
    set status = 'accepted', responded_at = now()
    where id = p_request_id;
    insert into public.notifications (user_id, actor_id, type)
    values (v_sender, v_me, 'request_accepted');
  else
    delete from public.friend_requests where id = p_request_id;
    insert into public.notifications (user_id, actor_id, type)
    values (v_sender, v_me, 'request_rejected');
  end if;
end;
$$;

create function public.cancel_friend_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_receiver uuid;
begin
  delete from public.friend_requests
  where id = p_request_id and sender_id = v_me and status = 'pending'
  returning receiver_id into v_receiver;

  if v_receiver is null then
    raise exception 'Request not found';
  end if;

  delete from public.notifications
  where user_id = v_receiver and actor_id = v_me and type = 'request_received';
end;
$$;

create function public.remove_friend(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
begin
  delete from public.friend_requests
  where status = 'accepted'
    and least(sender_id, receiver_id) = least(v_me, p_user_id)
    and greatest(sender_id, receiver_id) = greatest(v_me, p_user_id);

  if not found then
    raise exception 'Friend not found';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------

create function public.get_notifications()
returns table (
  id uuid,
  type text,
  actor_username text,
  created_at timestamptz,
  read_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select n.id, n.type, a.username, n.created_at, n.read_at
  from public.notifications n
  join public.profiles a on a.id = n.actor_id
  where n.user_id = auth.uid()
  order by n.created_at desc
  limit 100;
$$;

create function public.unread_notification_count()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.notifications
  where user_id = auth.uid() and read_at is null;
$$;

create function public.mark_notifications_read()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications
  set read_at = now()
  where user_id = auth.uid() and read_at is null;
$$;

-- ---------------------------------------------------------------------------
-- Permissions: functions are callable by signed-in users only, except the
-- sign-up availability check. The trigger function is not callable at all.
-- ---------------------------------------------------------------------------

revoke execute on function public.handle_new_user() from public, anon, authenticated;

revoke execute on function public.check_signup_available(text, text) from public;
grant execute on function public.check_signup_available(text, text) to anon, authenticated;

revoke execute on function public.search_users(text) from public, anon;
revoke execute on function public.get_friends_panel() from public, anon;
revoke execute on function public.send_friend_request(uuid) from public, anon;
revoke execute on function public.respond_to_friend_request(uuid, boolean) from public, anon;
revoke execute on function public.cancel_friend_request(uuid) from public, anon;
revoke execute on function public.remove_friend(uuid) from public, anon;
revoke execute on function public.get_notifications() from public, anon;
revoke execute on function public.unread_notification_count() from public, anon;
revoke execute on function public.mark_notifications_read() from public, anon;

grant execute on function public.search_users(text) to authenticated;
grant execute on function public.get_friends_panel() to authenticated;
grant execute on function public.send_friend_request(uuid) to authenticated;
grant execute on function public.respond_to_friend_request(uuid, boolean) to authenticated;
grant execute on function public.cancel_friend_request(uuid) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.get_notifications() to authenticated;
grant execute on function public.unread_notification_count() to authenticated;
grant execute on function public.mark_notifications_read() to authenticated;
