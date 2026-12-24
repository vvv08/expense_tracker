-- Trip expenses: categories, payment modes, expenses with equal shares,
-- settlements and a per-viewer report. Same pattern as the rest of the
-- schema: tables are select-only under RLS; writes go through the
-- security definer functions below. Members = trip creator + accepted
-- participants. "Today" for expenses is the date in India (IST).

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create function public.is_trip_member(p_trip_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.trips where id = p_trip_id and creator_id = p_user_id)
      or exists (
        select 1 from public.trip_participants
        where trip_id = p_trip_id and user_id = p_user_id and status = 'accepted'
      );
$$;

create function public.ist_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Kolkata')::date;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.trip_categories (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 30),
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create unique index trip_categories_name_key on public.trip_categories (trip_id, lower(name));

create table public.trip_payment_modes (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 30),
  created_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create unique index trip_payment_modes_name_key on public.trip_payment_modes (trip_id, lower(name));

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  paid_by uuid not null references public.profiles (id) on delete cascade,
  category_id uuid not null references public.trip_categories (id),
  payment_mode_id uuid not null references public.trip_payment_modes (id),
  description text not null check (char_length(btrim(description)) between 1 and 100),
  amount_paise integer not null check (amount_paise between 1 and 100000000),
  kind text not null check (kind in ('individual', 'group', 'on_behalf')),
  spent_on date not null,
  created_at timestamptz not null default now()
);
create index expenses_trip_idx on public.expenses (trip_id);

create table public.expense_shares (
  expense_id uuid not null references public.expenses (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  share_paise integer not null check (share_paise >= 0),
  primary key (expense_id, user_id)
);

create table public.settlements (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  payer_id uuid not null references public.profiles (id) on delete cascade,
  receiver_id uuid not null references public.profiles (id) on delete cascade,
  amount_paise integer not null check (amount_paise between 1 and 100000000),
  created_at timestamptz not null default now(),
  check (payer_id <> receiver_id)
);
create index settlements_trip_idx on public.settlements (trip_id);

alter table public.trip_categories enable row level security;
alter table public.trip_payment_modes enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_shares enable row level security;
alter table public.settlements enable row level security;

create policy "Trip members can read categories"
  on public.trip_categories for select to authenticated
  using (public.can_view_trip(trip_id));

create policy "Trip members can read payment modes"
  on public.trip_payment_modes for select to authenticated
  using (public.can_view_trip(trip_id));

-- Individual expenses are private to the person who entered them.
create policy "Payer reads own expenses; members read shared ones"
  on public.expenses for select to authenticated
  using (
    paid_by = (select auth.uid())
    or (kind <> 'individual' and public.can_view_trip(trip_id))
  );

create policy "Shares are visible with their expense"
  on public.expense_shares for select to authenticated
  using (exists (select 1 from public.expenses e where e.id = expense_id));

create policy "Trip members can read settlements"
  on public.settlements for select to authenticated
  using (public.can_view_trip(trip_id));

-- Notifications for expenses carry the description and an amount (a share or a payment).
alter table public.notifications
  add column expense_description text,
  add column amount_paise integer;

alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check check (
  type in (
    'request_received', 'request_accepted', 'request_rejected',
    'trip_invite_received', 'trip_invite_accepted', 'trip_invite_rejected', 'trip_deleted',
    'expense_added', 'expense_deleted', 'payment_recorded'
  )
);

-- ---------------------------------------------------------------------------
-- Categories and payment modes
-- ---------------------------------------------------------------------------

create function public.create_trip_category(p_trip_id uuid, p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_id uuid;
begin
  if not public.is_trip_member(p_trip_id, auth.uid()) then
    raise exception 'Trip not found';
  end if;
  if not exists (select 1 from public.trips where id = p_trip_id and status in ('pending', 'ongoing')) then
    raise exception 'Categories can only be added before the trip is completed';
  end if;
  if exists (select 1 from public.trip_categories where trip_id = p_trip_id and lower(name) = lower(v_name)) then
    raise exception 'duplicate_name';
  end if;
  insert into public.trip_categories (trip_id, name, created_by)
  values (p_trip_id, v_name, auth.uid())
  returning id into v_id;
  return v_id;
end;
$$;

create function public.create_trip_payment_mode(p_trip_id uuid, p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_id uuid;
begin
  if not public.is_trip_member(p_trip_id, auth.uid()) then
    raise exception 'Trip not found';
  end if;
  if not exists (select 1 from public.trips where id = p_trip_id and status in ('pending', 'ongoing')) then
    raise exception 'Payment modes can only be added before the trip is completed';
  end if;
  if exists (select 1 from public.trip_payment_modes where trip_id = p_trip_id and lower(name) = lower(v_name)) then
    raise exception 'duplicate_name';
  end if;
  insert into public.trip_payment_modes (trip_id, name, created_by)
  values (p_trip_id, v_name, auth.uid())
  returning id into v_id;
  return v_id;
end;
$$;

-- Everything the expense pages and wizards need, or null for non-members.
create function public.get_expense_setup(p_trip_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case when not public.is_trip_member(t.id, auth.uid()) then null else jsonb_build_object(
    'trip_name', t.name,
    'trip_status', t.status,
    'min_date', (t.created_at at time zone 'Asia/Kolkata')::date,
    'today', public.ist_today(),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'created_by', p.username) order by lower(c.name))
      from public.trip_categories c join public.profiles p on p.id = c.created_by
      where c.trip_id = t.id
    ), '[]'::jsonb),
    'payment_modes', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'created_by', p.username) order by lower(m.name))
      from public.trip_payment_modes m join public.profiles p on p.id = m.created_by
      where m.trip_id = t.id
    ), '[]'::jsonb),
    'members', (
      select jsonb_agg(jsonb_build_object('user_id', p.id, 'username', p.username, 'is_me', p.id = auth.uid()) order by p.username)
      from public.profiles p
      where public.is_trip_member(t.id, p.id)
    )
  ) end
  from public.trips t
  where t.id = p_trip_id;
$$;

-- ---------------------------------------------------------------------------
-- Expenses
-- ---------------------------------------------------------------------------

create function public.create_expense(
  p_trip_id uuid,
  p_category_id uuid,
  p_payment_mode_id uuid,
  p_description text,
  p_amount_paise integer,
  p_kind text,
  p_participant_ids uuid[],
  p_spent_on date
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_trip public.trips%rowtype;
  v_chosen uuid[];
  v_people uuid[];
  v_count integer;
  v_expense uuid;
  v_description text := btrim(coalesce(p_description, ''));
begin
  select * into v_trip from public.trips where id = p_trip_id;
  if v_trip.id is null or not public.is_trip_member(p_trip_id, v_me) then
    raise exception 'Trip not found';
  end if;
  if v_trip.status <> 'ongoing' then
    raise exception 'Expenses can only be added while the trip is ongoing';
  end if;
  if not exists (select 1 from public.trip_categories where id = p_category_id and trip_id = p_trip_id) then
    raise exception 'Category not found';
  end if;
  if not exists (select 1 from public.trip_payment_modes where id = p_payment_mode_id and trip_id = p_trip_id) then
    raise exception 'Payment mode not found';
  end if;
  if p_spent_on is null
     or p_spent_on > public.ist_today()
     or p_spent_on < (v_trip.created_at at time zone 'Asia/Kolkata')::date then
    raise exception 'Date must be between the trip start and today';
  end if;

  select coalesce(array_agg(distinct pid), '{}') into v_chosen
  from unnest(coalesce(p_participant_ids, '{}')) as pid;

  if p_kind = 'individual' then
    v_people := array[v_me];
  elsif p_kind in ('group', 'on_behalf') then
    if cardinality(v_chosen) = 0 then
      raise exception 'Choose at least one person';
    end if;
    if v_me = any(v_chosen) then
      raise exception 'Choose people other than yourself';
    end if;
    if exists (select 1 from unnest(v_chosen) as pid where not public.is_trip_member(p_trip_id, pid)) then
      raise exception 'Everyone in the split must be on the trip';
    end if;
    v_people := case when p_kind = 'group' then v_chosen || v_me else v_chosen end;
  else
    raise exception 'Unknown expense type';
  end if;

  insert into public.expenses (trip_id, paid_by, category_id, payment_mode_id, description, amount_paise, kind, spent_on)
  values (p_trip_id, v_me, p_category_id, p_payment_mode_id, v_description, p_amount_paise, p_kind, p_spent_on)
  returning id into v_expense;

  -- Equal shares; leftover paise go one each to the first people by username.
  v_count := cardinality(v_people);
  insert into public.expense_shares (expense_id, user_id, share_paise)
  select v_expense, ranked.id,
         p_amount_paise / v_count + case when ranked.n <= p_amount_paise % v_count then 1 else 0 end
  from (
    select p.id, row_number() over (order by p.username) as n
    from public.profiles p
    where p.id = any(v_people)
  ) ranked;

  insert into public.notifications (user_id, actor_id, type, trip_id, trip_name, expense_description, amount_paise)
  select s.user_id, v_me, 'expense_added', p_trip_id, v_trip.name, v_description, s.share_paise
  from public.expense_shares s
  where s.expense_id = v_expense and s.user_id <> v_me;

  return v_expense;
end;
$$;

create function public.delete_expense(p_expense_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_expense public.expenses%rowtype;
  v_trip_name text;
begin
  select e.* into v_expense
  from public.expenses e
  join public.trips t on t.id = e.trip_id
  where e.id = p_expense_id and e.paid_by = v_me and t.status = 'ongoing'
  for update of e;

  if v_expense.id is null then
    raise exception 'Expense not found or the trip is not ongoing';
  end if;

  select name into v_trip_name from public.trips where id = v_expense.trip_id;

  insert into public.notifications (user_id, actor_id, type, trip_id, trip_name, expense_description, amount_paise)
  select s.user_id, v_me, 'expense_deleted', v_expense.trip_id, v_trip_name, v_expense.description, s.share_paise
  from public.expense_shares s
  where s.expense_id = p_expense_id and s.user_id <> v_me;

  delete from public.expenses where id = p_expense_id;
end;
$$;

-- Expenses I entered, newest first.
create function public.get_my_expenses(p_trip_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(row_data order by spent_on desc, created_at desc), '[]'::jsonb)
  from (
    select
      e.spent_on,
      e.created_at,
      jsonb_build_object(
        'id', e.id,
        'description', e.description,
        'amount_paise', e.amount_paise,
        'kind', e.kind,
        'spent_on', e.spent_on,
        'category', c.name,
        'payment_mode', m.name,
        'split_with', coalesce((
          select jsonb_agg(p.username order by p.username)
          from public.expense_shares s join public.profiles p on p.id = s.user_id
          where s.expense_id = e.id and s.user_id <> e.paid_by
        ), '[]'::jsonb)
      ) as row_data
    from public.expenses e
    join public.trip_categories c on c.id = e.category_id
    join public.trip_payment_modes m on m.id = e.payment_mode_id
    where e.trip_id = p_trip_id and e.paid_by = auth.uid()
  ) rows_;
$$;

-- ---------------------------------------------------------------------------
-- Report and settlements
-- ---------------------------------------------------------------------------

-- Shared (group + on-behalf) figures for everyone, plus the caller's own
-- individual spends added in "with_mine" and "my_total". Null for non-members.
-- balance = paid - share + sent - received (positive: they are owed money).
create function public.get_expense_report(p_trip_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with
  members as (
    select p.id, p.username from public.profiles p where public.is_trip_member(p_trip_id, p.id)
  ),
  shared as (
    select * from public.expenses where trip_id = p_trip_id and kind <> 'individual'
  ),
  mine as (
    select * from public.expenses where trip_id = p_trip_id and kind = 'individual' and paid_by = auth.uid()
  ),
  people as (
    select
      m.id,
      m.username,
      coalesce((select sum(amount_paise) from shared where paid_by = m.id), 0) as paid,
      coalesce((
        select sum(s.share_paise) from public.expense_shares s join shared e on e.id = s.expense_id
        where s.user_id = m.id
      ), 0) as share,
      coalesce((select sum(amount_paise) from public.settlements where trip_id = p_trip_id and payer_id = m.id), 0) as sent,
      coalesce((select sum(amount_paise) from public.settlements where trip_id = p_trip_id and receiver_id = m.id), 0) as received
    from members m
  )
  select case when not public.is_trip_member(p_trip_id, auth.uid()) then null else jsonb_build_object(
    'shared_total', coalesce((select sum(amount_paise) from shared), 0),
    'my_individual_total', coalesce((select sum(amount_paise) from mine), 0),
    'my_total',
      coalesce((select share from people where id = auth.uid()), 0)
      + coalesce((select sum(amount_paise) from mine), 0),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', c.name,
        'shared', coalesce((select sum(amount_paise) from shared where category_id = c.id), 0),
        'with_mine',
          coalesce((select sum(amount_paise) from shared where category_id = c.id), 0)
          + coalesce((select sum(amount_paise) from mine where category_id = c.id), 0)
      ) order by lower(c.name))
      from public.trip_categories c where c.trip_id = p_trip_id
    ), '[]'::jsonb),
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'user_id', id,
        'username', username,
        'is_me', id = auth.uid(),
        'paid', paid,
        'share', share,
        'balance', paid - share + sent - received
      ) order by username)
      from people
    ), '[]'::jsonb)
  ) end;
$$;

-- The receiver (caller) records money received from another member.
create function public.record_settlement(p_trip_id uuid, p_payer_id uuid, p_amount_paise integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_trip_name text;
begin
  if not public.is_trip_member(p_trip_id, v_me) then
    raise exception 'Trip not found';
  end if;
  if p_payer_id = v_me or not public.is_trip_member(p_trip_id, p_payer_id) then
    raise exception 'Choose someone else on the trip';
  end if;
  select name into v_trip_name from public.trips where id = p_trip_id and status in ('ongoing', 'completed');
  if v_trip_name is null then
    raise exception 'Payments can be recorded once the trip is ongoing';
  end if;

  insert into public.settlements (trip_id, payer_id, receiver_id, amount_paise)
  values (p_trip_id, p_payer_id, v_me, p_amount_paise);

  insert into public.notifications (user_id, actor_id, type, trip_id, trip_name, amount_paise)
  values (p_payer_id, v_me, 'payment_recorded', p_trip_id, v_trip_name, p_amount_paise);
end;
$$;

-- Notifications now also return the expense description and amount.
drop function public.get_notifications();

create function public.get_notifications()
returns table (
  id uuid,
  type text,
  actor_username text,
  trip_name text,
  expense_description text,
  amount_paise integer,
  created_at timestamptz,
  read_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select n.id, n.type, a.username, n.trip_name, n.expense_description, n.amount_paise, n.created_at, n.read_at
  from public.notifications n
  join public.profiles a on a.id = n.actor_id
  where n.user_id = auth.uid()
  order by n.created_at desc
  limit 100;
$$;

-- ---------------------------------------------------------------------------
-- Permissions
-- ---------------------------------------------------------------------------

revoke execute on function public.is_trip_member(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.ist_today() from public, anon;
grant execute on function public.ist_today() to authenticated;

revoke execute on function public.create_trip_category(uuid, text) from public, anon;
revoke execute on function public.create_trip_payment_mode(uuid, text) from public, anon;
revoke execute on function public.get_expense_setup(uuid) from public, anon;
revoke execute on function public.create_expense(uuid, uuid, uuid, text, integer, text, uuid[], date) from public, anon;
revoke execute on function public.delete_expense(uuid) from public, anon;
revoke execute on function public.get_my_expenses(uuid) from public, anon;
revoke execute on function public.get_expense_report(uuid) from public, anon;
revoke execute on function public.record_settlement(uuid, uuid, integer) from public, anon;
revoke execute on function public.get_notifications() from public, anon;

grant execute on function public.create_trip_category(uuid, text) to authenticated;
grant execute on function public.create_trip_payment_mode(uuid, text) to authenticated;
grant execute on function public.get_expense_setup(uuid) to authenticated;
grant execute on function public.create_expense(uuid, uuid, uuid, text, integer, text, uuid[], date) to authenticated;
grant execute on function public.delete_expense(uuid) to authenticated;
grant execute on function public.get_my_expenses(uuid) to authenticated;
grant execute on function public.get_expense_report(uuid) to authenticated;
grant execute on function public.record_settlement(uuid, uuid, integer) to authenticated;
grant execute on function public.get_notifications() to authenticated;
