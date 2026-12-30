-- Fase 4. Ejecutar una sola vez en Supabase, después de esquema.sql.

-- El avatar que cada quien dibuja.
alter table public.perfiles add column avatar jsonb check (pg_column_size(avatar) < 1000);
grant update (avatar) on public.perfiles to authenticated;

-- La semana en curso de un grupo. Si aún no existe (lunes antes del cierre), la crea
-- con el mismo modo de premio que la anterior.
create function public.asegurar_semana(p_grupo uuid) returns public.semanas
language plpgsql security definer set search_path = '' as $$
declare s public.semanas;
begin
  if not coalesce(public.es_miembro(p_grupo), false) then raise exception 'No eres de este grupo'; end if;
  insert into public.semanas (grupo_id, inicio, modo)
  values (p_grupo, public.lunes_de(public.hoy()),
          coalesce((select modo from public.semanas
                    where grupo_id = p_grupo and inicio < public.lunes_de(public.hoy())
                    order by inicio desc limit 1), 'ganador'))
  on conflict (grupo_id, inicio) do nothing;
  select * into s from public.semanas where grupo_id = p_grupo and inicio = public.lunes_de(public.hoy());
  return s;
end $$;

revoke execute on function public.asegurar_semana(uuid) from public, anon;
grant execute on function public.asegurar_semana(uuid) to authenticated;
