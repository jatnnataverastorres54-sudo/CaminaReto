-- Burlas escritas por cada quien. Ejecutar una sola vez, después de fase6.sql.
alter table public.pullas add column texto text check (char_length(texto) between 1 and 80);

-- La función de antes no recibía el texto: se cambia por una que sí (y sigue sirviendo sin él).
drop function public.mandar_pulla(uuid, uuid, integer);

create function public.mandar_pulla(p_semana uuid, p_para uuid, p_frase integer, p_texto text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.semana_mia_abierta(p_semana), false) then raise exception 'No eres de este grupo'; end if;
  if p_para = auth.uid() or not exists (
    select 1 from public.posiciones(p_semana) p
    where p.usuario_id = p_para and p.puesto > 1
      and p.puesto = (select max(puesto) from public.posiciones(p_semana))
  ) then raise exception 'Las frases son solo para quien va de último'; end if;
  insert into public.pullas (semana_id, de_id, para_id, frase, texto)
  values (p_semana, auth.uid(), p_para, p_frase, nullif(trim(p_texto), ''))
  on conflict (semana_id, de_id, fecha)
  do update set frase = excluded.frase, para_id = excluded.para_id, texto = excluded.texto;
end $$;

revoke execute on function public.mandar_pulla(uuid, uuid, integer, text) from public, anon;
grant execute on function public.mandar_pulla(uuid, uuid, integer, text) to authenticated;

-- Cambiar lo que escribiste también avisa.
drop trigger al_cambiar_burla on public.pullas;
create trigger al_cambiar_burla after update on public.pullas
  for each row when (old.frase is distinct from new.frase or old.texto is distinct from new.texto or old.para_id is distinct from new.para_id)
  execute function public.aviso_de_burla();
