-- Trips: a creator invites friends; invitees accept or reject.
-- A trip is 'pending' until every invite is answered, then 'ongoing';
-- the creator can mark it 'completed'. As with friends, tables are
-- select-only under RLS and every write goes through the functions below.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 50),
  creator_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'ongoing', 'completed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index trips_creator_idx on public.trips (creator_id);

-- The creator is not a row here; only invited friends are.
create table public.trip_participants (
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'invited' check (status in ('invited', 'accepted', 'rejected')),
  invited_at timestamptz not null default now(),
  responded_at timestamptz,
  primary key (trip_id, user_id)
);

create index trip_participants_user_idx on public.trip_participants (user_id, status);

alter table public.trips enable row level security;
alter table public.trip_participants enable row level security;

-- Security definer so the two policies below don't query each other's
-- tables under RLS (which would recurse).
create function public.can_view_trip(p_trip_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.trips t
    where t.id = p_trip_id
      and (
        t.creator_id = auth.uid()
        or exists (
          select 1 from public.trip_participants tp
          where tp.trip_id = t.id and tp.user_id = auth.uid() and tp.status = 'accepted'
        )
      )
  );
$$;

create policy "Creator and accepted participants can read a trip"
  on public.trips for select
  to authenticated
  using (public.can_view_trip(id));

create policy "Users can read their own invites and those of trips they can see"
  on public.trip_participants for select
  to authenticated
  using ((select auth.uid()) = user_id or public.can_view_trip(trip_id));

-- Trip notifications keep the trip's name, so "deleted {trip}" still reads
-- correctly after the trip is gone.
alter table public.notifications
  add column trip_id uuid references public.trips (id) on delete set null,
  add column trip_name text;

alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (
  type in (
    'request_received',
    'request_accepted',
    'request_rejected',
    'trip_invite_received',
    'trip_invite_accepted',
    'trip_invite_rejected',
    'trip_deleted'
  )
);

-- ---------------------------------------------------------------------------
-- Writes
-- ---------------------------------------------------------------------------

-- Moves a pending trip to ongoing once no invite is left unanswered.
create function public.start_trip_if_all_answered(p_trip_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.trips
  set status = 'ongoing'
  where id = p_trip_id
    and status = 'pending'
    and not exists (
      select 1 from public.trip_participants
      where trip_id = p_trip_id and status = 'invited'
    );
$$;

create function public.create_trip(p_name text, p_participant_ids uuid[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_ids uuid[];
  v_trip uuid;
begin
  if v_me is null then
    raise exception 'Not authenticated';
  end if;
  if char_length(v_name) not between 1 and 50 then
    raise exception 'Trip name must be 1 to 50 characters';
  end if;

  select coalesce(array_agg(distinct pid), '{}')
  into v_ids
  from unnest(coalesce(p_participant_ids, '{}')) as pid
  where pid <> v_me;

  if exists (
    select 1
    from unnest(v_ids) as pid
    where not exists (
      select 1 from public.friend_requests fr
      where fr.status = 'accepted'
        and least(fr.sender_id, fr.receiver_id) = least(v_me, pid)
        and greatest(fr.sender_id, fr.receiver_id) = greatest(v_me, pid)
    )
  ) then
    raise exception 'You can only invite your friends';
  end if;

  insert into public.trips (name, creator_id, status)
  values (v_name, v_me, case when cardinality(v_ids) = 0 then 'ongoing' else 'pending' end)
  returning id into v_trip;

  insert into public.trip_participants (trip_id, user_id)
  select v_trip, pid from unnest(v_ids) as pid;

  insert into public.notifications (user_id, actor_id, type, trip_id, trip_name)
  select pid, v_me, 'trip_invite_received', v_trip, v_name from unnest(v_ids) as pid;

  return v_trip;
end;
$$;

create function public.respond_to_trip_invite(p_trip_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_creator uuid;
  v_name text;
begin
  select t.creator_id, t.name
  into v_creator, v_name
  from public.trip_participants tp
  join public.trips t on t.id = tp.trip_id
  where tp.trip_id = p_trip_id and tp.user_id = v_me and tp.status = 'invited'
  for update of tp;

  if v_creator is null then
    raise exception 'Trip request not found';
  end if;

  update public.trip_participants
  set status = case when p_accept then 'accepted' else 'rejected' end,
      responded_at = now()
  where trip_id = p_trip_id and user_id = v_me;

  insert into public.notifications (user_id, actor_id, type, trip_id, trip_name)
  values (
    v_creator,
    v_me,
    case when p_accept then 'trip_invite_accepted' else 'trip_invite_rejected' end,
    p_trip_id,
    v_name
  );

  perform public.start_trip_if_all_answered(p_trip_id);
end;
$$;

create function public.cancel_trip_invite(p_trip_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.trip_participants tp
  using public.trips t
  where t.id = tp.trip_id
    and tp.trip_id = p_trip_id
    and tp.user_id = p_user_id
    and tp.status = 'invited'
    and t.creator_id = auth.uid();

  if not found then
    raise exception 'Invite not found';
  end if;

  delete from public.notifications
  where user_id = p_user_id and trip_id = p_trip_id and type = 'trip_invite_received';

  perform public.start_trip_if_all_answered(p_trip_id);
end;
$$;

create function public.complete_trip(p_trip_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.trips
  set status = 'completed', completed_at = now()
  where id = p_trip_id and creator_id = auth.uid() and status = 'ongoing';

  if not found then
    raise exception 'Only the creator can complete an ongoing trip';
  end if;
end;
$$;

create function public.delete_trip(p_trip_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_name text;
begin
  select name into v_name
  from public.trips
  where id = p_trip_id and creator_id = v_me and status in ('pending', 'ongoing')
  for update;

  if v_name is null then
    raise exception 'Only the creator can delete a pending or ongoing trip';
  end if;

  insert into public.notifications (user_id, actor_id, type, trip_id, trip_name)
  select user_id, v_me, 'trip_deleted', p_trip_id, v_name
  from public.trip_participants
  where trip_id = p_trip_id and status in ('invited', 'accepted');

  delete from public.trips where id = p_trip_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reads
-- ---------------------------------------------------------------------------

create function public.get_my_trips()
returns table (
  trip_id uuid,
  name text,
  status text,
  creator_username text,
  is_creator boolean,
  accepted_count integer,
  pending_count integer,
  created_at timestamptz,
  completed_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id,
    t.name,
    t.status,
    c.username,
    t.creator_id = auth.uid(),
    (select count(*) from public.trip_participants tp where tp.trip_id = t.id and tp.status = 'accepted')::integer,
    (select count(*) from public.trip_participants tp where tp.trip_id = t.id and tp.status = 'invited')::integer,
    t.created_at,
    t.completed_at
  from public.trips t
  join public.profiles c on c.id = t.creator_id
  where t.creator_id = auth.uid()
     or exists (
       select 1 from public.trip_participants tp
       where tp.trip_id = t.id and tp.user_id = auth.uid() and tp.status = 'accepted'
     )
  order by coalesce(t.completed_at, t.created_at) desc;
$$;

create function public.get_trip_requests()
returns table (
  trip_id uuid,
  name text,
  creator_username text,
  invited_at timestamptz,
  participants jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id,
    t.name,
    c.username,
    mine.invited_at,
    coalesce(
      (
        select jsonb_agg(jsonb_build_object('username', p.username, 'status', tp.status) order by p.username)
        from public.trip_participants tp
        join public.profiles p on p.id = tp.user_id
        where tp.trip_id = t.id
          and tp.status in ('invited', 'accepted')
          and tp.user_id <> auth.uid()
      ),
      '[]'::jsonb
    )
  from public.trip_participants mine
  join public.trips t on t.id = mine.trip_id
  join public.profiles c on c.id = t.creator_id
  where mine.user_id = auth.uid() and mine.status = 'invited'
  order by mine.invited_at desc;
$$;

create function public.get_trip(p_trip_id uuid)
returns table (
  trip_id uuid,
  name text,
  status text,
  creator_username text,
  is_creator boolean,
  created_at timestamptz,
  completed_at timestamptz,
  participants jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id,
    t.name,
    t.status,
    c.username,
    t.creator_id = auth.uid(),
    t.created_at,
    t.completed_at,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object('user_id', p.id, 'username', p.username, 'status', tp.status)
          order by p.username
        )
        from public.trip_participants tp
        join public.profiles p on p.id = tp.user_id
        where tp.trip_id = t.id
      ),
      '[]'::jsonb
    )
  from public.trips t
  join public.profiles c on c.id = t.creator_id
  where t.id = p_trip_id and public.can_view_trip(t.id);
$$;

-- Its return type gains trip_name, so it must be dropped and recreated.
drop function public.get_notifications();

create function public.get_notifications()
returns table (
  id uuid,
  type text,
  actor_username text,
  trip_name text,
  created_at timestamptz,
  read_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select n.id, n.type, a.username, n.trip_name, n.created_at, n.read_at
  from public.notifications n
  join public.profiles a on a.id = n.actor_id
  where n.user_id = auth.uid()
  order by n.created_at desc
  limit 100;
$$;

-- ---------------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------------

revoke execute on function public.start_trip_if_all_answered(uuid) from public, anon, authenticated;

-- Used inside RLS policies, so signed-in users must be able to run it.
revoke execute on function public.can_view_trip(uuid) from public, anon;
grant execute on function public.can_view_trip(uuid) to authenticated;

revoke execute on function public.create_trip(text, uuid[]) from public, anon;
revoke execute on function public.respond_to_trip_invite(uuid, boolean) from public, anon;
revoke execute on function public.cancel_trip_invite(uuid, uuid) from public, anon;
revoke execute on function public.complete_trip(uuid) from public, anon;
revoke execute on function public.delete_trip(uuid) from public, anon;
revoke execute on function public.get_my_trips() from public, anon;
revoke execute on function public.get_trip_requests() from public, anon;
revoke execute on function public.get_trip(uuid) from public, anon;
revoke execute on function public.get_notifications() from public, anon;

grant execute on function public.create_trip(text, uuid[]) to authenticated;
grant execute on function public.respond_to_trip_invite(uuid, boolean) to authenticated;
grant execute on function public.cancel_trip_invite(uuid, uuid) to authenticated;
grant execute on function public.complete_trip(uuid) to authenticated;
grant execute on function public.delete_trip(uuid) to authenticated;
grant execute on function public.get_my_trips() to authenticated;
grant execute on function public.get_trip_requests() to authenticated;
grant execute on function public.get_trip(uuid) to authenticated;
grant execute on function public.get_notifications() to authenticated;
