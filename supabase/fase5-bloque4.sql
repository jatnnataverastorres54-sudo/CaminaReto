-- Fase 5, bloque 4: retos 2 contra 2 y foto del castigo. Ejecutar una sola vez, después de fase5-pullas.sql.

---------------------------------------------------------------- Retos 2 contra 2

-- jugadores: [quien reta, su pareja, rival, rival]. Empieza al día siguiente de que acepten los cuatro.
create table public.duelos (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos on delete cascade,
  jugadores uuid[] not null check (cardinality(jugadores) = 4),
  aceptaron uuid[] not null,
  rechazado_por uuid,
  dias integer not null check (dias in (1, 3, 7)),
  apuesta text not null check (char_length(apuesta) between 1 and 60),
  inicio date,
  pasos integer[], -- los de cada jugador, guardados cuando el reto termina
  creado_en timestamptz not null default now()
);
-- Solo se llega a la tabla por las funciones de abajo.
alter table public.duelos enable row level security;
revoke all on public.duelos from anon, authenticated;

create function public.crear_duelo(p_grupo uuid, p_pareja uuid, p_rival1 uuid, p_rival2 uuid, p_dias integer, p_apuesta text)
returns void language plpgsql security definer set search_path = '' as $$
declare v uuid[] := array[auth.uid(), p_pareja, p_rival1, p_rival2];
begin
  if not coalesce(public.es_miembro(p_grupo), false) then raise exception 'No eres de este grupo'; end if;
  -- Bloquea el grupo para que no se creen dos retos a la vez con la misma gente.
  perform 1 from public.grupos where id = p_grupo for update;
  if (select count(*) from public.miembros where grupo_id = p_grupo and usuario_id = any (v)) <> 4 then
    raise exception 'Escoge tres personas distintas del grupo';
  end if;
  if exists (
    select 1 from public.duelos d
    where d.grupo_id = p_grupo and d.rechazado_por is null and d.jugadores && v
      and ((d.inicio is null and d.creado_en > now() - interval '3 days')
        or public.hoy() <= d.inicio + d.dias - 1)
  ) then raise exception 'Alguien de esos ya está en otro reto'; end if;
  insert into public.duelos (grupo_id, jugadores, aceptaron, dias, apuesta)
  values (p_grupo, v, array[auth.uid()], p_dias, trim(p_apuesta));
end $$;

-- Aceptar o rechazar. Quien retó lo cancela rechazándolo.
create function public.responder_duelo(p_duelo uuid, p_acepta boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare d public.duelos;
begin
  select * into d from public.duelos where id = p_duelo for update;
  if not found or not coalesce(auth.uid() = any (d.jugadores), false) or not public.es_miembro(d.grupo_id) then
    raise exception 'Este reto no es tuyo';
  end if;
  if d.inicio is not null or d.rechazado_por is not null or d.creado_en <= now() - interval '3 days' then
    raise exception 'Este reto ya no se puede contestar';
  end if;
  if not p_acepta then
    update public.duelos set rechazado_por = auth.uid() where id = p_duelo;
  elsif not auth.uid() = any (d.aceptaron) then
    update public.duelos
    set aceptaron = d.aceptaron || auth.uid(),
        inicio = case when cardinality(d.aceptaron) = 3 then public.hoy() + 1 end
    where id = p_duelo;
  end if;
end $$;

-- Los retos recientes del grupo, con su estado y los pasos de cada jugador.
create function public.leer_duelos(p_grupo uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  if not coalesce(public.es_miembro(p_grupo), false) then raise exception 'No eres de este grupo'; end if;

  -- El marcador queda fijo al mediodía del día siguiente, para dar tiempo a sincronizar.
  update public.duelos d set pasos = (
    select array_agg(coalesce((select sum(p.pasos) from public.pasos_diarios p
                               where p.usuario_id = j.id and p.fecha between d.inicio and d.inicio + d.dias - 1), 0)::int
                     order by j.orden)
    from unnest(d.jugadores) with ordinality as j(id, orden))
  where d.grupo_id = p_grupo and d.pasos is null and d.inicio is not null
    and (now() at time zone public.zona()) >= (d.inicio + d.dias) + time '12:00';

  select coalesce(jsonb_agg(to_jsonb(t) order by t.creado_en desc), '[]') into r from (
    select d.id, d.jugadores, d.aceptaron, d.rechazado_por, d.dias, d.apuesta, d.creado_en,
      case
        when d.rechazado_por is not null then 'rechazado'
        when d.inicio is null then 'pendiente'
        when public.hoy() < d.inicio then 'manana'
        when public.hoy() <= d.inicio + d.dias - 1 then 'en_marcha'
        when d.pasos is null then 'contando'
        else 'terminado'
      end as estado,
      d.inicio + d.dias - public.hoy() as quedan,
      coalesce(d.pasos, (
        select array_agg(coalesce((select sum(p.pasos) from public.pasos_diarios p
                                   where p.usuario_id = j.id and p.fecha between d.inicio and d.inicio + d.dias - 1), 0)::int
                         order by j.orden)
        from unnest(d.jugadores) with ordinality as j(id, orden))) as pasos
    from public.duelos d
    where d.grupo_id = p_grupo
      and case
            when d.inicio is null then d.creado_en > now() - interval '3 days'
            else public.hoy() < d.inicio + d.dias + 7
          end
  ) t;
  return r;
end $$;

revoke execute on function public.crear_duelo(uuid, uuid, uuid, uuid, integer, text), public.responder_duelo(uuid, boolean), public.leer_duelos(uuid) from public, anon;
grant execute on function public.crear_duelo(uuid, uuid, uuid, uuid, integer, text), public.responder_duelo(uuid, boolean), public.leer_duelos(uuid) to authenticated;

---------------------------------------------------------------- Foto del castigo

alter table public.semanas add column foto_en timestamptz;

-- Carpeta privada: fotos/<grupo>/<semana>.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pruebas', 'pruebas', false, 3145728, array['image/jpeg']);

create function public.puede_subir_foto(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.semanas s
    where p_ruta = s.grupo_id || '/' || s.id || '.jpg'
      and s.cerrada_en is not null and auth.uid() in (s.ganador_id, s.perdedor_id)
      and public.es_miembro(s.grupo_id))
$$;

create function public.puede_ver_foto(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.semanas s
    where p_ruta = s.grupo_id || '/' || s.id || '.jpg' and public.es_miembro(s.grupo_id))
$$;

create policy "pruebas ver" on storage.objects for select to authenticated
  using (bucket_id = 'pruebas' and public.puede_ver_foto(name));
create policy "pruebas subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'pruebas' and public.puede_subir_foto(name));
create policy "pruebas cambiar" on storage.objects for update to authenticated
  using (bucket_id = 'pruebas' and public.puede_subir_foto(name))
  with check (bucket_id = 'pruebas' and public.puede_subir_foto(name));

-- Anota que el reto ya tiene foto.
create function public.guardar_foto(p_semana uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.semanas set foto_en = now()
  where id = p_semana and cerrada_en is not null and auth.uid() in (ganador_id, perdedor_id)
    and public.es_miembro(grupo_id);
  if not found then raise exception 'Solo quien ganó o quien paga puede subir la foto'; end if;
end $$;

revoke execute on function public.puede_subir_foto(text), public.puede_ver_foto(text), public.guardar_foto(uuid) from public, anon;
grant execute on function public.puede_subir_foto(text), public.puede_ver_foto(text), public.guardar_foto(uuid) to authenticated;
