-- =====================================================================
-- orkutauradon: banco de dados completo (rode UMA vez no SQL Editor)
-- =====================================================================

-- ---------- tabelas ----------
create table if not exists public.profiles (
  id       text primary key check (id ~ '^[a-z0-9_]{3,15}$'),
  owner    uuid not null,
  name     text not null,
  bio      text,
  avatar   text,
  cover    text,
  verified boolean not null default false,
  ring     text,
  ts       bigint not null
);

-- cores e papel de parede de cada personagem (pode rodar de novo sem problema)
alter table public.profiles add column if not exists theme     jsonb;
alter table public.profiles add column if not exists wallpaper text;
alter table public.profiles add column if not exists relationship text;

create table if not exists public.communities (
  id      text primary key,
  creator text not null,
  name    text not null,
  about   text,
  avatar  text,
  cover   text,
  ts      bigint not null
);

create table if not exists public.community_members (
  id           text primary key,
  community_id text not null,
  handle       text not null,
  ts           bigint not null
);

create table if not exists public.posts (
  id           text primary key,
  handle       text not null,
  text         text not null default '',
  image        text,
  images       text[],
  video        text,
  color        text,
  mood         text,
  community_id text,
  repost_of    text,
  ts           bigint not null,
  edited_at    bigint,
  likes        text[] not null default '{}',
  dislikes     text[] not null default '{}'
);

create table if not exists public.replies (
  id        text primary key,
  post_id   text not null,
  handle    text not null,
  to_handle text,
  text      text not null default '',
  image     text,
  ts        bigint not null
);

create table if not exists public.follows (
  id          text primary key,
  from_handle text not null,
  to_handle   text not null,
  ts          bigint not null
);

create table if not exists public.notifs (
  id          text primary key,
  to_handle   text not null,
  from_handle text not null,
  type        text not null,
  post_id     text,
  reply_id    text,
  text        text,
  ts          bigint not null
);

create table if not exists public.trends (
  id   text primary key,
  tag  text not null,
  note text,
  ts   bigint not null
);

create table if not exists public.depoimentos (
  id          text primary key,
  from_handle text    not null,
  to_handle   text    not null,
  text        text    not null check (char_length(text) between 1 and 500),
  approved    boolean not null default false,
  ts          bigint  not null,
  check (from_handle <> to_handle)
);

create index if not exists posts_ts_idx        on public.posts (ts desc);
create index if not exists replies_post_idx    on public.replies (post_id);
create index if not exists notifs_to_idx       on public.notifs (to_handle, ts desc);
create index if not exists depoimentos_to_idx  on public.depoimentos (to_handle);

-- ---------- função: o @ pertence à conta logada? ----------
create or replace function public.owns_handle(h text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles p where p.id = h and p.owner = auth.uid())
$$;

-- ---------- função: curtir / descurtir ----------
create or replace function public.react_post(p_post text, p_handle text, p_kind text, p_add boolean)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.owns_handle(p_handle) then
    raise exception 'sem permissão' using errcode = '42501';
  end if;
  if p_kind not in ('like','dislike') then
    raise exception 'tipo inválido';
  end if;
  if p_add then
    update public.posts set likes = array_remove(likes, p_handle), dislikes = array_remove(dislikes, p_handle) where id = p_post;
    if p_kind = 'like' then
      update public.posts set likes = array_append(likes, p_handle) where id = p_post;
    else
      update public.posts set dislikes = array_append(dislikes, p_handle) where id = p_post;
    end if;
  elsif p_kind = 'like' then
    update public.posts set likes = array_remove(likes, p_handle) where id = p_post;
  else
    update public.posts set dislikes = array_remove(dislikes, p_handle) where id = p_post;
  end if;
end $$;
grant execute on function public.react_post(text, text, text, boolean) to authenticated;

-- ---------- função: trocar o @ (nick) mantendo recados, amigos, depoimentos etc. ----------
create or replace function public.rename_handle(p_old text, p_new text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.owns_handle(p_old) then
    raise exception 'sem permissão' using errcode = '42501';
  end if;
  if p_new !~ '^[a-z0-9_]{3,15}$' then
    raise exception 'nick inválido';
  end if;
  if p_new = p_old then return; end if;
  if exists (select 1 from public.profiles where id = p_new) then
    raise exception 'Esse @ já existe' using errcode = '23505';
  end if;

  update public.profiles set id = p_new where id = p_old;

  update public.posts set handle = p_new where handle = p_old;
  update public.posts set likes    = array_replace(likes,    p_old, p_new) where p_old = any(likes);
  update public.posts set dislikes = array_replace(dislikes, p_old, p_new) where p_old = any(dislikes);

  update public.replies set handle    = p_new where handle    = p_old;
  update public.replies set to_handle = p_new where to_handle = p_old;

  update public.follows set from_handle = p_new where from_handle = p_old;
  update public.follows set to_handle   = p_new where to_handle   = p_old;
  update public.follows set id = from_handle || '~' || to_handle
    where from_handle = p_new or to_handle = p_new;

  update public.notifs set from_handle = p_new where from_handle = p_old;
  update public.notifs set to_handle   = p_new where to_handle   = p_old;
  update public.notifs set id = case type
      when 'follow' then 'f~' || from_handle || '~' || to_handle
      when 'like'   then 'l~' || post_id || '~' || from_handle
      when 'reply'  then 'r~' || reply_id || '~' || to_handle
      else id end
    where from_handle = p_new or to_handle = p_new;

  update public.depoimentos set from_handle = p_new where from_handle = p_old;
  update public.depoimentos set to_handle   = p_new where to_handle   = p_old;

  update public.communities set creator = p_new where creator = p_old;
  update public.community_members set handle = p_new where handle = p_old;
  update public.community_members set id = community_id || '~' || handle where handle = p_new;
end $$;
grant execute on function public.rename_handle(text, text) to authenticated;

-- ---------- depoimentos: quem recebe só pode mudar o "approved" ----------
create or replace function public.depo_only_approve()
returns trigger language plpgsql as $$
begin
  -- a troca de @ (função rename_handle, que roda como dono do banco) pode mexer nos nomes
  if current_user <> 'authenticated' then return new; end if;
  if new.id <> old.id or new.from_handle <> old.from_handle or new.to_handle <> old.to_handle
     or new.text <> old.text or new.ts <> old.ts then
    raise exception 'só é possível aprovar ou recusar';
  end if;
  return new;
end $$;
drop trigger if exists depo_only_approve on public.depoimentos;
create trigger depo_only_approve before update on public.depoimentos
  for each row execute function public.depo_only_approve();

-- ---------- permissões e regras (RLS) ----------
do $$
declare t text;
begin
  foreach t in array array['profiles','communities','community_members','posts','replies','follows','notifs','trends','depoimentos']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- perfis
drop policy if exists "profiles ler" on public.profiles;
create policy "profiles ler" on public.profiles for select to authenticated using (true);
drop policy if exists "profiles criar" on public.profiles;
create policy "profiles criar" on public.profiles for insert to authenticated with check (owner = auth.uid());
drop policy if exists "profiles editar" on public.profiles;
create policy "profiles editar" on public.profiles for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists "profiles apagar" on public.profiles;
create policy "profiles apagar" on public.profiles for delete to authenticated using (owner = auth.uid());

-- recados (posts)
drop policy if exists "posts ler" on public.posts;
create policy "posts ler" on public.posts for select to authenticated using (true);
drop policy if exists "posts criar" on public.posts;
create policy "posts criar" on public.posts for insert to authenticated with check (
  public.owns_handle(handle)
  and (community_id is null or exists (
    select 1 from public.community_members m where m.community_id = posts.community_id and m.handle = posts.handle))
);
drop policy if exists "posts editar" on public.posts;
create policy "posts editar" on public.posts for update to authenticated using (public.owns_handle(handle)) with check (public.owns_handle(handle));
drop policy if exists "posts apagar" on public.posts;
create policy "posts apagar" on public.posts for delete to authenticated using (public.owns_handle(handle));

-- respostas
drop policy if exists "replies ler" on public.replies;
create policy "replies ler" on public.replies for select to authenticated using (true);
drop policy if exists "replies criar" on public.replies;
create policy "replies criar" on public.replies for insert to authenticated with check (public.owns_handle(handle));
drop policy if exists "replies apagar" on public.replies;
create policy "replies apagar" on public.replies for delete to authenticated using (public.owns_handle(handle));

-- amigos
drop policy if exists "follows ler" on public.follows;
create policy "follows ler" on public.follows for select to authenticated using (true);
drop policy if exists "follows criar" on public.follows;
create policy "follows criar" on public.follows for insert to authenticated with check (public.owns_handle(from_handle));
drop policy if exists "follows apagar" on public.follows;
create policy "follows apagar" on public.follows for delete to authenticated using (public.owns_handle(from_handle));

-- avisos (Página de Recados)
drop policy if exists "notifs ler" on public.notifs;
create policy "notifs ler" on public.notifs for select to authenticated using (public.owns_handle(to_handle) or public.owns_handle(from_handle));
drop policy if exists "notifs criar" on public.notifs;
create policy "notifs criar" on public.notifs for insert to authenticated with check (public.owns_handle(from_handle));
drop policy if exists "notifs apagar" on public.notifs;
create policy "notifs apagar" on public.notifs for delete to authenticated using (public.owns_handle(from_handle) or public.owns_handle(to_handle));

-- assuntos do momento (todo mundo edita)
drop policy if exists "trends ler" on public.trends;
create policy "trends ler" on public.trends for select to authenticated using (true);
drop policy if exists "trends criar" on public.trends;
create policy "trends criar" on public.trends for insert to authenticated with check (true);
drop policy if exists "trends apagar" on public.trends;
create policy "trends apagar" on public.trends for delete to authenticated using (true);

-- comunidades
drop policy if exists "communities ler" on public.communities;
create policy "communities ler" on public.communities for select to authenticated using (true);
drop policy if exists "communities criar" on public.communities;
create policy "communities criar" on public.communities for insert to authenticated with check (public.owns_handle(creator));
drop policy if exists "communities editar" on public.communities;
create policy "communities editar" on public.communities for update to authenticated using (public.owns_handle(creator)) with check (public.owns_handle(creator));
drop policy if exists "communities apagar" on public.communities;
create policy "communities apagar" on public.communities for delete to authenticated using (public.owns_handle(creator));

drop policy if exists "membros ler" on public.community_members;
create policy "membros ler" on public.community_members for select to authenticated using (true);
drop policy if exists "membros criar" on public.community_members;
create policy "membros criar" on public.community_members for insert to authenticated with check (public.owns_handle(handle));
drop policy if exists "membros apagar" on public.community_members;
create policy "membros apagar" on public.community_members for delete to authenticated using (public.owns_handle(handle));

-- depoimentos
drop policy if exists "depo ler" on public.depoimentos;
create policy "depo ler" on public.depoimentos for select to authenticated
  using (approved or public.owns_handle(from_handle) or public.owns_handle(to_handle));
drop policy if exists "depo escrever" on public.depoimentos;
create policy "depo escrever" on public.depoimentos for insert to authenticated
  with check (approved = false and from_handle <> to_handle and public.owns_handle(from_handle));
drop policy if exists "depo aprovar" on public.depoimentos;
create policy "depo aprovar" on public.depoimentos for update to authenticated
  using (public.owns_handle(to_handle)) with check (public.owns_handle(to_handle));
drop policy if exists "depo apagar" on public.depoimentos;
create policy "depo apagar" on public.depoimentos for delete to authenticated
  using (public.owns_handle(from_handle) or public.owns_handle(to_handle));

-- ---------- fotos e vídeos (bucket "media") ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', true, 26214400)
on conflict (id) do update set public = true, file_size_limit = 26214400;

drop policy if exists "media enviar" on storage.objects;
create policy "media enviar" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "media apagar" on storage.objects;
create policy "media apagar" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- atualização ao vivo ----------
do $$
declare t text;
begin
  foreach t in array array['profiles','communities','community_members','posts','replies','follows','notifs','trends','depoimentos']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;


-- Atualizacao: caracteres ilimitados, suporte a GIFs e borda nas imagens
alter table if exists public.posts add column if not exists color text default '';
alter table if exists public.posts alter column color type text;
alter table if exists public.posts alter column text type text;
alter table if exists public.replies alter column text type text;
alter table if exists public.depoimentos alter column text type text;

do $$
declare
  r record;
begin
  for r in
    select conname, conrelid::regclass as tbl
    from pg_constraint
    where contype = 'c'
      and conrelid in ('public.posts'::regclass, 'public.replies'::regclass, 'public.depoimentos'::regclass)
      and pg_get_constraintdef(oid) ilike '%length%'
  loop
    execute format('alter table %s drop constraint if exists %I', r.tbl, r.conname);
  end loop;
end $$;

update storage.buckets set allowed_mime_types = null where id = 'media';
notify pgrst, 'reload schema';

-- Atualizacao: BuddyPoke - cada personagem guarda o proprio visual (codigo do boneco),
-- assim os amigos podem ser escolhidos pelo @ na hora de pokear.
alter table public.profiles add column if not exists buddy text;
notify pgrst, 'reload schema';
