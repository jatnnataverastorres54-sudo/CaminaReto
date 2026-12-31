-- Las burlas se le pueden mandar a cualquiera del grupo. Ejecutar una sola vez, después de fase7.sql.
create or replace function public.mandar_pulla(p_semana uuid, p_para uuid, p_frase integer, p_texto text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.semana_mia_abierta(p_semana), false) then raise exception 'No eres de este grupo'; end if;
  if p_para = auth.uid() or not exists (select 1 from public.posiciones(p_semana) p where p.usuario_id = p_para)
  then raise exception 'Elige a otra persona del reto'; end if;
  insert into public.pullas (semana_id, de_id, para_id, frase, texto)
  values (p_semana, auth.uid(), p_para, p_frase, nullif(trim(p_texto), ''))
  on conflict (semana_id, de_id, fecha)
  do update set frase = excluded.frase, para_id = excluded.para_id, texto = excluded.texto;
end $$;
