-- Fase 5, bloque 5: avisos con la app cerrada (Android). Ejecutar una sola vez, después de fase5-bloque4.sql.
-- La base de datos anota cada aviso en una cola y llama a la función `avisar`, que los envía.

create extension if not exists pg_net;

-- Un teléfono por fila: a quién pertenece y en qué idioma quiere los avisos.
create table public.telefonos (
  token text primary key check (char_length(token) between 20 and 4096),
  usuario_id uuid not null references public.perfiles on delete cascade,
  idioma text not null default 'es' check (idioma in ('es', 'en')),
  actualizado_en timestamptz not null default now()
);

create table public.cola_avisos (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.perfiles on delete cascade,
  titulo_es text not null,
  cuerpo_es text not null,
  titulo_en text not null,
  cuerpo_en text not null,
  creado_en timestamptz not null default now()
);

-- Para no repetir "te pasó" de la misma persona el mismo día.
create table public.avisos_enviados (
  usuario_id uuid not null references public.perfiles on delete cascade,
  clave text not null,
  fecha date not null default public.hoy(),
  primary key (usuario_id, clave, fecha)
);

-- Desde la app no se llega a estas tablas.
alter table public.telefonos enable row level security;
alter table public.cola_avisos enable row level security;
alter table public.avisos_enviados enable row level security;
revoke all on public.telefonos, public.cola_avisos, public.avisos_enviados from anon, authenticated;

create function public.guardar_telefono(p_token text, p_idioma text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  insert into public.telefonos (token, usuario_id, idioma) values (p_token, auth.uid(), p_idioma)
  on conflict (token) do update set usuario_id = excluded.usuario_id, idioma = excluded.idioma, actualizado_en = now();
end $$;

-- Al cerrar sesión, ese teléfono deja de recibir avisos.
create function public.borrar_telefono(p_token text) returns void
language sql security definer set search_path = '' as
$$ delete from public.telefonos where token = p_token and usuario_id = auth.uid() $$;

revoke execute on function public.guardar_telefono(text, text), public.borrar_telefono(text) from public, anon;
grant execute on function public.guardar_telefono(text, text), public.borrar_telefono(text) to authenticated;

---------------------------------------------------------------- Enviar la cola

create function public.llamar_avisar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(url := 'https://mwnzdawdxjxordqqfoou.supabase.co/functions/v1/avisar', body := '{}'::jsonb);
  return null;
end $$;

create trigger al_encolar after insert on public.cola_avisos
  for each statement execute function public.llamar_avisar();

---------------------------------------------------------------- Cuándo se avisa

create function public.aviso_de_burla() returns trigger
language plpgsql security definer set search_path = '' as $$
declare quien text; grupo text;
begin
  select p.nombre into quien from public.perfiles p where p.id = new.de_id;
  select g.nombre into grupo from public.semanas s join public.grupos g on g.id = s.grupo_id where s.id = new.semana_id;
  insert into public.cola_avisos (usuario_id, titulo_es, cuerpo_es, titulo_en, cuerpo_en)
  values (new.para_id, quien || ' te mandó una burla 👀', 'Abre Pasly para verla. ' || grupo,
          quien || ' taunted you 👀', 'Open Pasly to see it. ' || grupo);
  return null;
end $$;

create trigger al_mandar_burla after insert on public.pullas
  for each row execute function public.aviso_de_burla();

create function public.aviso_de_reto() returns trigger
language plpgsql security definer set search_path = '' as $$
declare quien text;
begin
  select nombre into quien from public.perfiles where id = new.jugadores[1];
  insert into public.cola_avisos (usuario_id, titulo_es, cuerpo_es, titulo_en, cuerpo_en)
  select j, '⚔️ ¡Te retan!', quien || ' armó un 2 vs 2. Se apuesta: ' || new.apuesta,
         '⚔️ You''ve been challenged!', quien || ' set up a 2 vs 2. At stake: ' || new.apuesta
  from unnest(new.jugadores[2:4]) as j;
  return null;
end $$;

create trigger al_retar after insert on public.duelos
  for each row execute function public.aviso_de_reto();

create function public.aviso_de_resultado() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.cola_avisos (usuario_id, titulo_es, cuerpo_es, titulo_en, cuerpo_en)
  select m.usuario_id, '🏁 Ya hay resultado', 'Abre Pasly para ver quién invita en ' || g.nombre,
         '🏁 The result is in', 'Open Pasly to see who treats in ' || g.nombre
  from public.miembros m join public.grupos g on g.id = m.grupo_id
  where m.grupo_id = new.grupo_id;
  return null;
end $$;

create trigger al_cerrar_reto after update of cerrada_en on public.semanas
  for each row when (old.cerrada_en is null and new.cerrada_en is not null)
  execute function public.aviso_de_resultado();

-- Cuando alguien sube pasos, avisa a quienes acaba de pasar.
create function public.aviso_te_pasaron() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  antes integer := 0;
  subida integer;
  s record;
  otro record;
  mios integer;
  quien text;
  nuevos integer;
begin
  if tg_op = 'UPDATE' then antes := old.pasos; end if;
  subida := new.pasos - antes;
  if subida <= 0 then return null; end if;
  select nombre into quien from public.perfiles where id = new.usuario_id;

  for s in
    select w.id, g.nombre from public.miembros m
    join public.semanas w on w.grupo_id = m.grupo_id
    join public.grupos g on g.id = m.grupo_id
    where m.usuario_id = new.usuario_id and w.cerrada_en is null
      and new.fecha between w.inicio and w.inicio + w.dias - 1
      and public.hoy() between w.inicio and w.inicio + w.dias - 1
  loop
    select p.pasos into mios from public.posiciones(s.id) p where p.usuario_id = new.usuario_id;
    for otro in
      select p.usuario_id from public.posiciones(s.id) p
      where p.usuario_id <> new.usuario_id and p.pasos > 0 and p.pasos < mios and p.pasos >= mios - subida
    loop
      insert into public.avisos_enviados (usuario_id, clave)
      values (otro.usuario_id, 'paso:' || s.id || ':' || new.usuario_id)
      on conflict do nothing;
      get diagnostics nuevos = row_count;
      if nuevos > 0 then
        insert into public.cola_avisos (usuario_id, titulo_es, cuerpo_es, titulo_en, cuerpo_en)
        values (otro.usuario_id, '¡' || quien || ' te pasó!', 'En ' || s.nombre || '. Muévete.',
                quien || ' passed you!', 'In ' || s.nombre || '. Get moving.');
      end if;
    end loop;
  end loop;
  return null;
end $$;

create trigger al_subir_pasos after insert or update of pasos on public.pasos_diarios
  for each row execute function public.aviso_te_pasaron();

revoke execute on function public.llamar_avisar(), public.aviso_de_burla(), public.aviso_de_reto(),
  public.aviso_de_resultado(), public.aviso_te_pasaron() from public, anon, authenticated;

-- La función que envía (con la clave de servicio) necesita leer y borrar estas dos tablas.
grant select, delete on public.cola_avisos, public.telefonos to service_role;
