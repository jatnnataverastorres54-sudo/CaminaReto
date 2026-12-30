-- Fase 5, bloque 2: retos de 1, 2 o 4 semanas. Ejecutar una sola vez, después de fase4.sql.

-- "semanas" guarda ahora un reto de cualquier duración. Siempre empieza en lunes.
alter table public.grupos add column dias integer not null default 7 check (dias in (7, 14, 28));
alter table public.semanas add column dias integer not null default 7 check (dias in (7, 14, 28));

-- El reto en curso. Si no existe, empieza donde terminó el anterior.
create or replace function public.asegurar_semana(p_grupo uuid) returns public.semanas
language plpgsql security definer set search_path = '' as $$
declare
  s public.semanas;
  v_dias integer;
  v_inicio date;
begin
  if not coalesce(public.es_miembro(p_grupo), false) then raise exception 'No eres de este grupo'; end if;
  select * into s from public.semanas
  where grupo_id = p_grupo and inicio <= public.hoy() order by inicio desc limit 1;
  if s.id is not null and public.hoy() < s.inicio + s.dias then return s; end if;

  select dias into v_dias from public.grupos where id = p_grupo;
  -- Si pasó mucho tiempo sin retos, se empieza en este lunes.
  v_inicio := case when s.id is not null and public.hoy() < s.inicio + s.dias + v_dias
                   then s.inicio + s.dias else public.lunes_de(public.hoy()) end;
  insert into public.semanas (grupo_id, inicio, modo, dias)
  values (p_grupo, v_inicio, coalesce(s.modo, 'ganador'), v_dias)
  on conflict (grupo_id, inicio) do nothing;
  select * into s from public.semanas where grupo_id = p_grupo and inicio = v_inicio;
  return s;
end $$;

-- El modo del premio para el próximo reto.
create or replace function public.elegir_modo(p_grupo uuid, p_modo text) returns public.semanas
language plpgsql security definer set search_path = '' as $$
declare
  actual public.semanas;
  s public.semanas;
begin
  actual := public.asegurar_semana(p_grupo); -- también comprueba que sea del grupo
  insert into public.semanas (grupo_id, inicio, modo, dias)
  values (p_grupo, actual.inicio + actual.dias, p_modo, (select dias from public.grupos where id = p_grupo))
  on conflict (grupo_id, inicio) do update set modo = excluded.modo
  returning * into s;
  return s;
end $$;

-- La duración cambia a partir del próximo reto; el que está en curso no se toca.
create function public.elegir_duracion(p_grupo uuid, p_dias integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.es_miembro(p_grupo), false) then raise exception 'No eres de este grupo'; end if;
  update public.grupos set dias = p_dias where id = p_grupo;
  update public.semanas set dias = p_dias
  where grupo_id = p_grupo and inicio > public.hoy() and cerrada_en is null;
end $$;

create or replace function public.posiciones(p_semana uuid)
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
    where p.fecha between s.inicio and s.inicio + s.dias - 1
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

create or replace function public.cerrar_semanas() returns void
language plpgsql security definer set search_path = '' as $$
declare
  s public.semanas;
  v_ganador uuid;
  v_perdedor uuid;
  v_premio text;
begin
  -- Un reto cierra el lunes siguiente a su último día, a las 12:00.
  for s in select * from public.semanas
           where cerrada_en is null and not public.plazo_abierto(inicio + dias - 7)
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

    -- El siguiente reto queda creado, con el mismo modo si nadie eligió otro.
    insert into public.semanas (grupo_id, inicio, modo, dias)
    select s.grupo_id, s.inicio + s.dias, s.modo, g.dias from public.grupos g where g.id = s.grupo_id
    on conflict (grupo_id, inicio) do nothing;
  end loop;
end $$;

revoke execute on function public.elegir_duracion(uuid, integer) from public, anon;
grant execute on function public.elegir_duracion(uuid, integer) to authenticated;
