-- Whether an email already has an account. Used by the sign-up wizard
-- (email taken) and the log-in wizard (no account with this email).
-- Note: this deliberately reveals whether an email is registered.

create function public.check_email_registered(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.users where lower(email) = lower(btrim(p_email))
  );
$$;

revoke execute on function public.check_email_registered(text) from public;
grant execute on function public.check_email_registered(text) to anon, authenticated;
