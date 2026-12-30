-- Fase 5, bloque 3: frases para quien va de último. Ejecutar una sola vez, después de fase5.sql.

-- Una frase por persona y por día en cada reto; las frases están en la app, aquí va su número.
create table public.pullas (
  semana_id uuid not null references public.semanas on delete cascade,
  de_id uuid not null references public.perfiles on delete cascade,
  para_id uuid not null references public.perfiles on delete cascade,
  fecha date not null default public.hoy(),
  frase integer not null check (frase between 0 and 20),
  primary key (semana_id, de_id, fecha)
);
alter table public.pullas enable row level security;
revoke all on public.pullas from anon, authenticated;
grant select on public.pullas to authenticated;
create policy ver on public.pullas for select to authenticated
  using (exists (select 1 from public.semanas s where s.id = semana_id));

create function public.mandar_pulla(p_semana uuid, p_para uuid, p_frase integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.semana_mia_abierta(p_semana), false) then raise exception 'No eres de este grupo'; end if;
  if p_para = auth.uid() or not exists (
    select 1 from public.posiciones(p_semana) p
    where p.usuario_id = p_para and p.puesto > 1
      and p.puesto = (select max(puesto) from public.posiciones(p_semana))
  ) then raise exception 'Las frases son solo para quien va de último'; end if;
  insert into public.pullas (semana_id, de_id, para_id, frase)
  values (p_semana, auth.uid(), p_para, p_frase)
  on conflict (semana_id, de_id, fecha) do update set frase = excluded.frase, para_id = excluded.para_id;
end $$;

revoke execute on function public.mandar_pulla(uuid, uuid, integer) from public, anon;
grant execute on function public.mandar_pulla(uuid, uuid, integer) to authenticated;
