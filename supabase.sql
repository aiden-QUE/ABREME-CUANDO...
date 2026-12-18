-- Ejecuta este archivo en Supabase > SQL Editor.
-- Crea perfiles, estrellas, historial, permisos y validaciones.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);

create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, role) values (new.id, 'user')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute procedure public.create_profile_for_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create table if not exists public.stars (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('triste','feliz','miedo','enojo','carino','inseguro','extranar','solo','confundido','motivado')),
  color text not null check (color in ('blue','yellow','purple','red','pink','green','orange','sky','white','gold')),
  message text not null check (char_length(trim(message)) between 1 and 1200),
  is_activity boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activities_only_when_missing check (not is_activity or category = 'extranar')
);

create table if not exists public.star_openings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  star_id uuid not null references public.stars(id) on delete restrict,
  opened_at timestamptz not null default now(),
  unique(user_id, star_id)
);

alter table public.profiles enable row level security;
alter table public.stars enable row level security;
alter table public.star_openings enable row level security;

drop policy if exists "Users read own profile, admins read all" on public.profiles;
create policy "Users read own profile, admins read all" on public.profiles
for select to authenticated using (id = (select auth.uid()) or public.is_admin());

drop policy if exists "Users read active stars" on public.stars;
create policy "Users read active stars" on public.stars
for select to authenticated using (active = true or public.is_admin());

drop policy if exists "Admins insert stars" on public.stars;
create policy "Admins insert stars" on public.stars
for insert to authenticated with check (public.is_admin());

drop policy if exists "Admins update stars" on public.stars;
create policy "Admins update stars" on public.stars
for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own openings" on public.star_openings;
create policy "Users read own openings" on public.star_openings
for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "Users create own openings" on public.star_openings;
create policy "Users create own openings" on public.star_openings
for insert to authenticated with check (user_id = (select auth.uid()));

-- Máximo dos estrellas con el mismo texto normalizado en toda la colección.
create or replace function public.limit_duplicate_star_messages()
returns trigger language plpgsql set search_path = ''
as $$
declare
  duplicate_count integer;
begin
  select count(*) into duplicate_count
  from public.stars
  where lower(trim(message)) = lower(trim(new.message))
    and (tg_op = 'INSERT' or id <> new.id);
  if duplicate_count >= 2 then
    raise exception 'Ese mensaje ya aparece dos veces. Escribe uno diferente.';
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_star_message_limit on public.stars;
create trigger enforce_star_message_limit
before insert or update of message on public.stars
for each row execute procedure public.limit_duplicate_star_messages();

-- IMPORTANTE: tras crear TU cuenta desde la página, busca su UUID en
-- Authentication > Users y ejecuta esta consulta sustituyendo el UUID:
-- update public.profiles set role = 'admin' where id = 'TU-UUID-AQUI';
