create table public.quotes (
  id         bigint generated always as identity primary key,
  -- Null marks a starter quote that ships with the app and belongs to nobody.
  owner_id   text default auth.uid() references auth."user"(id) on delete cascade,
  text       text not null check (char_length(btrim(text)) between 1 and 1000),
  source     text check (char_length(source) <= 200),
  -- Only http(s), because the app renders this as a link other people can click.
  link       text check (char_length(link) <= 2000 and link ~* '^https?://'),
  -- "Why this matters to me". Personal: no public function may return it.
  reason     text check (char_length(reason) <= 1000),
  is_public  boolean not null default false,
  -- Set by the site operator only; see the column grants below.
  approved   boolean not null default false,
  created_at timestamptz not null default now()
);

create index quotes_owner_id_idx on public.quotes (owner_id);

alter table public.quotes enable row level security;

create policy "quotes_select_own" on public.quotes for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "quotes_insert_own" on public.quotes for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "quotes_update_own" on public.quotes for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "quotes_delete_own" on public.quotes for delete
  to authenticated using ((select auth.uid()) = owner_id);

-- Column grants keep users from approving their own quotes or changing the owner.
grant select, delete on public.quotes to authenticated;
grant insert (text, source, link, reason, is_public) on public.quotes to authenticated;
grant update (text, source, link, reason, is_public) on public.quotes to authenticated;

-- Without this, an approved quote could be edited into something nobody reviewed.
create function public.reset_quote_approval() returns trigger
  language plpgsql set search_path = ''
  as $$
begin
  if (new.text, new.source, new.link) is distinct from (old.text, old.source, old.link) then
    new.approved := false;
  end if;
  return new;
end;
$$;

create trigger quotes_reset_approval before update on public.quotes
  for each row execute function public.reset_quote_approval();

-- One random quote of the caller. The previous one comes back only if it is the only one.
create function public.random_own_quote(previous_id bigint default null)
  returns table (id bigint, text text, source text, link text, reason text)
  language sql volatile security invoker set search_path = ''
  as $$
    select q.id, q.text, q.source, q.link, q.reason
    from public.quotes q
    where q.owner_id = (select auth.uid())
    order by (q.id is not distinct from previous_id), random()
    limit 1
  $$;

-- Definer, because guests have no access to the table: a policy would expose every
-- column, including the reason and the owner. This returns only what may be public.
create function public.random_public_quote(previous_id bigint default null)
  returns table (id bigint, text text, source text, link text)
  language sql volatile security definer set search_path = ''
  as $$
    select q.id, q.text, q.source, q.link
    from public.quotes q
    where q.is_public and q.approved
    order by (q.id is not distinct from previous_id), random()
    limit 1
  $$;

revoke execute on function public.random_own_quote(bigint) from public, anon;
grant execute on function public.random_own_quote(bigint) to authenticated;
revoke execute on function public.random_public_quote(bigint) from public;
grant execute on function public.random_public_quote(bigint) to anon, authenticated;
