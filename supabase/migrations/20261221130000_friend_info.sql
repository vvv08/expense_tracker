-- A friend's contact details, for the Info popup on the Friends list.
-- Returns a row only when the two users are accepted friends; everyone
-- else (pending requests, strangers, removed friends) gets nothing.

create function public.get_friend_info(p_user_id uuid)
returns table (username text, email text, phone text, friends_since timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.username, u.email::text, p.phone, coalesce(fr.responded_at, fr.created_at)
  from public.friend_requests fr
  join public.profiles p on p.id = p_user_id
  join auth.users u on u.id = p_user_id
  where fr.status = 'accepted'
    and auth.uid() is not null
    and least(fr.sender_id, fr.receiver_id) = least(auth.uid(), p_user_id)
    and greatest(fr.sender_id, fr.receiver_id) = greatest(auth.uid(), p_user_id);
$$;

revoke execute on function public.get_friend_info(uuid) from public, anon;
grant execute on function public.get_friend_info(uuid) to authenticated;
