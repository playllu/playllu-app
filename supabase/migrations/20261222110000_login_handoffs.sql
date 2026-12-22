-- =============================================================================
-- PLAYLLU, STEP 6 — carrying a login from hrajfotbal.com to playllu.com.
--
-- A login is a cookie, and a browser never shows one site's cookie to another.
-- So a plain redirect would sign every player out. Instead the old address,
-- where the player IS signed in, writes down a one-time code for them, and the
-- new address exchanges it for a session of its own.
--
--   * THE CODE IS STORED HASHED. Reading this table gives nobody a login.
--   * SIXTY SECONDS, ONCE. It has to survive one redirect. Consuming it marks
--     it used in the same statement, so two requests cannot both succeed.
--   * NOBODY BUT THE SERVER. No client role may read, write or call any of it.
-- =============================================================================

create table public.login_handoffs (
  code_hash text primary key,
  auth_user_id uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '60 seconds',
  used_at timestamptz,
  constraint login_handoffs_hash_format check (code_hash ~ '^[0-9a-f]{64}$')
);

comment on table public.login_handoffs is
  'One-time codes that carry a login between our own domains. Hashed, sixty seconds, service role only.';

alter table public.login_handoffs enable row level security;

create function public.create_login_handoff(p_auth_user_id uuid, p_code_hash text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Nothing here is worth keeping once it has expired.
  delete from public.login_handoffs where expires_at < now() - interval '1 hour';
  insert into public.login_handoffs (code_hash, auth_user_id) values (p_code_hash, p_auth_user_id);
end $$;

create function public.consume_login_handoff(p_code_hash text)
returns uuid
language sql
security definer
set search_path = ''
as $$
  update public.login_handoffs
     set used_at = now()
   where code_hash = p_code_hash and used_at is null and expires_at > now()
  returning auth_user_id;
$$;

revoke all on table public.login_handoffs from public, anon, authenticated;
revoke all on function public.create_login_handoff(uuid, text) from public, anon, authenticated;
revoke all on function public.consume_login_handoff(text) from public, anon, authenticated;
grant execute on function public.create_login_handoff(uuid, text) to service_role;
grant execute on function public.consume_login_handoff(text) to service_role;

do $$
begin
  if has_function_privilege('authenticated', 'public.consume_login_handoff(text)', 'execute')
     or has_function_privilege('anon', 'public.create_login_handoff(uuid, text)', 'execute')
     or has_table_privilege('authenticated', 'public.login_handoffs', 'select') then
    raise exception 'handoff: a client can reach the login codes';
  end if;
end $$;
