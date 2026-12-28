-- Category details for Overall expense.
-- 1. The report's categories now include their id (for the Details link).
-- 2. get_category_expenses: every shared expense in a category plus the
--    caller's own individual ones (never anyone else's individual ones).

create or replace function public.get_expense_report(p_trip_id uuid)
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
        'id', c.id,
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

create function public.get_category_expenses(p_trip_id uuid, p_category_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with
  cat as (
    select c.* from public.trip_categories c
    where c.id = p_category_id and c.trip_id = p_trip_id
  ),
  visible as (
    select e.* from public.expenses e
    where e.trip_id = p_trip_id
      and e.category_id = p_category_id
      and (e.kind <> 'individual' or e.paid_by = auth.uid())
  )
  select case
    when not public.is_trip_member(p_trip_id, auth.uid()) or not exists (select 1 from cat) then null
    else jsonb_build_object(
      'name', (select name from cat),
      'shared_total', coalesce((select sum(amount_paise) from visible where kind <> 'individual'), 0),
      'with_mine', coalesce((select sum(amount_paise) from visible), 0),
      'expenses', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', e.id,
          'description', e.description,
          'spent_on', e.spent_on,
          'amount_paise', e.amount_paise,
          'kind', e.kind,
          'payment_mode', m.name,
          'paid_by', payer.username,
          'is_mine', e.paid_by = auth.uid(),
          'my_share', coalesce((
            select s.share_paise from public.expense_shares s
            where s.expense_id = e.id and s.user_id = auth.uid()
          ), 0),
          'split_with', coalesce((
            select jsonb_agg(p.username order by p.username)
            from public.expense_shares s join public.profiles p on p.id = s.user_id
            where s.expense_id = e.id
          ), '[]'::jsonb)
        ) order by e.spent_on desc, e.created_at desc)
        from visible e
        join public.trip_payment_modes m on m.id = e.payment_mode_id
        join public.profiles payer on payer.id = e.paid_by
      ), '[]'::jsonb)
    )
  end;
$$;

revoke execute on function public.get_category_expenses(uuid, uuid) from public, anon;
grant execute on function public.get_category_expenses(uuid, uuid) to authenticated;
