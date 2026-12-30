-- CaminaReto: tablas, permisos y reglas. Se ejecuta una sola vez en Supabase.

-- Zona horaria con la que se decide cuándo empieza y termina la semana.
create function public.zona() returns text
language sql immutable set search_path = '' as $$ select 'America/Santo_Domingo' $$;

create function public.hoy() returns date
language sql stable set search_path = '' as $$ select (now() at time zone public.zona())::date $$;

create function public.lunes_de(f date) returns date
language sql immutable set search_path = '' as $$ select f - (extract(isodow from f)::int - 1) $$;

-- Los pasos de una semana se pueden sincronizar hasta el lunes siguiente a las 12:00.
create function public.plazo_abierto(inicio date) returns boolean
language sql stable set search_path = '' as
$$ select (now() at time zone public.zona()) < (inicio + 7) + time '12:00' $$;

---------------------------------------------------------------- Tablas

create table public.perfiles (
  id uuid primary key references auth.users on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 30)
);

create table public.grupos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 40),
  codigo text not null unique,
  creado_en timestamptz not null default now()
);

create table public.miembros (
  grupo_id uuid not null references public.grupos on delete cascade,
  usuario_id uuid not null references public.perfiles on delete cascade,
  unido_en timestamptz not null default now(),
  primary key (grupo_id, usuario_id)
);

create table public.pasos_diarios (
  usuario_id uuid not null references public.perfiles on delete cascade,
  fecha date not null,
  pasos integer not null check (pasos between 0 and 100000),
  actualizado_en timestamptz not null default now(),
  primary key (usuario_id, fecha)
);

create table public.semanas (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos on delete cascade,
  inicio date not null check (extract(isodow from inicio) = 1),
  modo text not null default 'ganador' check (modo in ('ganador', 'ruleta', 'votacion', 'perdedor')),
  cerrada_en timestamptz,
  ganador_id uuid references public.perfiles on delete set null,
  perdedor_id uuid references public.perfiles on delete set null,
  premio text check (char_length(premio) <= 60),
  cumplida_en timestamptz,
  unique (grupo_id, inicio)
);

create table public.opciones_premio (
  id uuid primary key default gen_random_uuid(),
  semana_id uuid not null references public.semanas on delete cascade,
  texto text not null check (char_length(texto) between 1 and 60),
  propuesta_por uuid not null default auth.uid() references public.perfiles on delete cascade,
  unique (id, semana_id)
);

create table public.votos (
  semana_id uuid not null references public.semanas on delete cascade,
  usuario_id uuid not null default auth.uid() references public.perfiles on delete cascade,
  opcion_id uuid not null,
  primary key (semana_id, usuario_id),
  foreign key (opcion_id, semana_id) references public.opciones_premio (id, semana_id) on delete cascade
);

-- Foto de la tabla de posiciones al cerrar: el historial no cambia después.
create table public.resultados (
  semana_id uuid not null references public.semanas on delete cascade,
  usuario_id uuid not null references public.perfiles on delete cascade,
  pasos integer not null,
  dias_ganados integer not null,
  puesto integer not null,
  primary key (semana_id, usuario_id)
);

---------------------------------------------------------------- Ayudas para los permisos

create function public.es_miembro(g uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.miembros where grupo_id = g and usuario_id = auth.uid()) $$;

create function public.comparte_grupo(u uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select u = auth.uid() or exists (
     select 1 from public.miembros a join public.miembros b using (grupo_id)
     where a.usuario_id = auth.uid() and b.usuario_id = u) $$;

create function public.semana_mia_abierta(s uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.semanas
     where id = s and cerrada_en is null and public.es_miembro(grupo_id)) $$;

---------------------------------------------------------------- Permisos (RLS)

alter table public.perfiles enable row level security;
alter table public.grupos enable row level security;
alter table public.miembros enable row level security;
alter table public.pasos_diarios enable row level security;
alter table public.semanas enable row level security;
alter table public.opciones_premio enable row level security;
alter table public.votos enable row level security;
alter table public.resultados enable row level security;

revoke all on public.perfiles, public.grupos, public.miembros, public.pasos_diarios,
  public.semanas, public.opciones_premio, public.votos, public.resultados from anon, authenticated;

grant select on public.perfiles, public.grupos, public.miembros, public.pasos_diarios,
  public.semanas, public.opciones_premio, public.votos, public.resultados to authenticated;
grant update (nombre) on public.perfiles to authenticated;
grant delete on public.miembros to authenticated;
grant insert, update on public.pasos_diarios to authenticated;
grant insert (semana_id, texto) on public.opciones_premio to authenticated;
grant insert (semana_id, opcion_id), update (semana_id, opcion_id) on public.votos to authenticated;

create policy ver on public.perfiles for select to authenticated using (public.comparte_grupo(id));
create policy editar on public.perfiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy ver on public.grupos for select to authenticated using (public.es_miembro(id));
create policy ver on public.miembros for select to authenticated using (public.es_miembro(grupo_id));
create policy salir on public.miembros for delete to authenticated using (usuario_id = auth.uid());

create policy ver on public.pasos_diarios for select to authenticated using (public.comparte_grupo(usuario_id));
create policy guardar on public.pasos_diarios for insert to authenticated
  with check (usuario_id = auth.uid() and fecha <= public.hoy() and public.plazo_abierto(public.lunes_de(fecha)));
create policy corregir on public.pasos_diarios for update to authenticated
  using (usuario_id = auth.uid() and public.plazo_abierto(public.lunes_de(fecha)))
  with check (usuario_id = auth.uid() and fecha <= public.hoy() and public.plazo_abierto(public.lunes_de(fecha)));

create policy ver on public.semanas for select to authenticated using (public.es_miembro(grupo_id));
create policy ver on public.resultados for select to authenticated
  using (exists (select 1 from public.semanas s where s.id = semana_id));
create policy ver on public.opciones_premio for select to authenticated
  using (exists (select 1 from public.semanas s where s.id = semana_id));
create policy proponer on public.opciones_premio for insert to authenticated
  with check (propuesta_por = auth.uid() and public.semana_mia_abierta(semana_id));
create policy ver on public.votos for select to authenticated
  using (exists (select 1 from public.semanas s where s.id = semana_id));
create policy votar on public.votos for insert to authenticated
  with check (usuario_id = auth.uid() and public.semana_mia_abierta(semana_id));
create policy cambiar on public.votos for update to authenticated
  using (usuario_id = auth.uid() and public.semana_mia_abierta(semana_id))
  with check (usuario_id = auth.uid() and public.semana_mia_abierta(semana_id));

---------------------------------------------------------------- Acciones de la app

-- Cada cuenta nueva recibe su perfil.
create function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (id, nombre)
  values (new.id, left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'nombre'), ''),
                                split_part(new.email, '@', 1)), 30));
  return new;
end $$;

create trigger al_crear_cuenta after insert on auth.users
  for each row execute function public.crear_perfil();

create function public.crear_grupo(p_nombre text) returns public.grupos
language plpgsql security definer set search_path = '' as $$
declare
  letras constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- sin 0/O ni 1/I
  nuevo public.grupos;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  loop
    begin
      insert into public.grupos (nombre, codigo)
      select trim(p_nombre), string_agg(substr(letras, 1 + floor(random() * 32)::int, 1), '')
      from generate_series(1, 6)
      returning * into nuevo;
      exit;
    exception when unique_violation then null; -- código repetido: probar otro
    end;
  end loop;
  insert into public.miembros (grupo_id, usuario_id) values (nuevo.id, auth.uid());
  insert into public.semanas (grupo_id, inicio) values (nuevo.id, public.lunes_de(public.hoy()));
  return nuevo;
end $$;

create function public.unirse_grupo(p_codigo text) returns public.grupos
language plpgsql security definer set search_path = '' as $$
declare g public.grupos;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  select * into g from public.grupos where codigo = upper(trim(p_codigo));
  if not found then raise exception 'No existe un grupo con ese código'; end if;
  insert into public.miembros (grupo_id, usuario_id) values (g.id, auth.uid()) on conflict do nothing;
  return g;
end $$;

-- El modo del premio solo se cambia antes de que empiece la semana (la próxima).
create function public.elegir_modo(p_grupo uuid, p_modo text) returns public.semanas
language plpgsql security definer set search_path = '' as $$
declare s public.semanas;
begin
  if not coalesce(public.es_miembro(p_grupo), false) then raise exception 'No eres de este grupo'; end if;
  insert into public.semanas (grupo_id, inicio, modo)
  values (p_grupo, public.lunes_de(public.hoy()) + 7, p_modo)
  on conflict (grupo_id, inicio) do update set modo = excluded.modo
  returning * into s;
  return s;
end $$;

-- En los modos 'ganador' y 'perdedor', esa persona escoge el premio al cerrar.
create function public.escoger_premio(p_semana uuid, p_premio text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.semanas set premio = trim(p_premio)
  where id = p_semana and cerrada_en is not null and premio is null
    and ((modo = 'ganador' and ganador_id = auth.uid())
      or (modo = 'perdedor' and perdedor_id = auth.uid()
          and exists (select 1 from public.opciones_premio o
                      where o.semana_id = p_semana and o.texto = trim(p_premio))));
  if not found then raise exception 'No puedes escoger este premio'; end if;
end $$;

-- Solo quien recibe la invitación puede marcarla como cumplida.
create function public.marcar_cumplida(p_semana uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.semanas set cumplida_en = now()
  where id = p_semana and ganador_id = auth.uid() and cumplida_en is null;
  if not found then raise exception 'Solo quien ganó puede marcarla'; end if;
end $$;

-- Tabla de posiciones de una semana. Compiten quienes estaban en el grupo ese lunes
-- (en la primera semana del grupo, todos).
create function public.posiciones(p_semana uuid)
returns table (usuario_id uuid, pasos integer, dias_ganados integer, puesto integer)
language sql stable security definer set search_path = '' as $$
  with s as (select * from public.semanas where id = p_semana
             and (auth.uid() is null or public.es_miembro(grupo_id))),
  quienes as (
    select m.usuario_id from s join public.miembros m using (grupo_id)
    where (m.unido_en at time zone public.zona())::date <= s.inicio
       or not exists (select 1 from public.semanas a where a.grupo_id = s.grupo_id and a.inicio < s.inicio)
  ),
  dias as (
    select p.usuario_id, p.pasos, max(p.pasos) over (partition by p.fecha) as mejor
    from public.pasos_diarios p join quienes using (usuario_id) cross join s
    where p.fecha between s.inicio and s.inicio + 6
  ),
  totales as (
    select q.usuario_id,
           coalesce(sum(d.pasos), 0)::int as pasos,
           count(*) filter (where d.pasos = d.mejor and d.mejor > 0)::int as dias_ganados
    from quienes q left join dias d using (usuario_id)
    group by q.usuario_id
  )
  select t.usuario_id, t.pasos, t.dias_ganados,
         rank() over (order by t.pasos desc, t.dias_ganados desc)::int
  from totales t
$$;

-- Cierra las semanas vencidas. La ejecuta Supabase sola (ver cron.sql).
create function public.cerrar_semanas() returns void
language plpgsql security definer set search_path = '' as $$
declare
  s public.semanas;
  v_ganador uuid;
  v_perdedor uuid;
  v_premio text;
begin
  for s in select * from public.semanas
           where cerrada_en is null and not public.plazo_abierto(inicio)
           order by inicio for update
  loop
    insert into public.resultados (semana_id, usuario_id, pasos, dias_ganados, puesto)
    select s.id, p.* from public.posiciones(s.id) p;

    v_ganador := null; v_perdedor := null; v_premio := null;

    -- Si hay empate en el primer o en el último puesto, nadie paga.
    if (select count(*) filter (where puesto = 1) = 1
           and count(*) filter (where puesto = (select max(puesto) from public.resultados where semana_id = s.id)) = 1
           and count(*) >= 2
        from public.resultados where semana_id = s.id) then
      select usuario_id into v_ganador from public.resultados where semana_id = s.id and puesto = 1;
      select usuario_id into v_perdedor from public.resultados where semana_id = s.id order by puesto desc limit 1;

      if s.modo = 'ruleta' then
        select texto into v_premio from public.opciones_premio where semana_id = s.id order by random() limit 1;
      elsif s.modo = 'votacion' then
        select o.texto into v_premio from public.opciones_premio o
        left join public.votos v on v.opcion_id = o.id
        where o.semana_id = s.id
        group by o.id order by count(v.usuario_id) desc, random() limit 1;
      end if;
    end if;

    update public.semanas
    set cerrada_en = now(), ganador_id = v_ganador, perdedor_id = v_perdedor, premio = v_premio
    where id = s.id;

    -- La semana actual queda creada, con el mismo modo si nadie eligió otro.
    insert into public.semanas (grupo_id, inicio, modo)
    values (s.grupo_id, public.lunes_de(public.hoy()), s.modo)
    on conflict (grupo_id, inicio) do nothing;
  end loop;
end $$;

revoke execute on all functions in schema public from public, anon;
revoke execute on function public.cerrar_semanas(), public.crear_perfil() from authenticated;
grant execute on function
  public.zona(), public.hoy(), public.lunes_de(date), public.plazo_abierto(date),
  public.es_miembro(uuid), public.comparte_grupo(uuid), public.semana_mia_abierta(uuid),
  public.crear_grupo(text), public.unirse_grupo(text), public.elegir_modo(uuid, text),
  public.escoger_premio(uuid, text), public.marcar_cumplida(uuid), public.posiciones(uuid)
to authenticated;
