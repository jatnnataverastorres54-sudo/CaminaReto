-- Recuperar la contraseña con una pregunta de seguridad. Ejecutar una sola vez.

create extension if not exists pgcrypto with schema extensions;

-- La respuesta se guarda cifrada y nadie puede leer esta tabla desde la app.
create table public.seguridad (
  usuario_id uuid primary key references public.perfiles on delete cascade,
  pregunta text not null check (char_length(pregunta) between 1 and 80),
  respuesta text not null,
  fallos integer not null default 0,
  bloqueada_hasta timestamptz
);
alter table public.seguridad enable row level security;
revoke all on public.seguridad from anon, authenticated;

create function public.guardar_pregunta(p_pregunta text, p_respuesta text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  if coalesce(char_length(trim(p_respuesta)), 0) < 2 then raise exception 'La respuesta es muy corta'; end if;
  insert into public.seguridad (usuario_id, pregunta, respuesta)
  values (auth.uid(), p_pregunta, extensions.crypt(lower(trim(p_respuesta)), extensions.gen_salt('bf', 10)))
  on conflict (usuario_id) do update
    set pregunta = excluded.pregunta, respuesta = excluded.respuesta, fallos = 0, bloqueada_hasta = null;
end $$;

-- Las preguntas de las cuentas con ese nombre de usuario.
create function public.preguntas_de(p_usuario text) returns setof text
language sql stable security definer set search_path = '' as $$
  select distinct s.pregunta from public.seguridad s join public.perfiles p on p.id = s.usuario_id
  where lower(trim(p.nombre)) = lower(trim(p_usuario))
$$;

-- Si la respuesta es correcta pone la contraseña nueva y devuelve el correo de la cuenta;
-- si no, devuelve null. Tras 5 fallos la cuenta espera una hora.
create function public.recuperar_clave(p_usuario text, p_respuesta text, p_nueva text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_ids uuid[];
  v_correo text;
begin
  if coalesce(char_length(p_nueva), 0) < 8 then raise exception 'La contraseña necesita 8 caracteres o más'; end if;

  select array_agg(s.usuario_id) into v_ids
  from public.seguridad s join public.perfiles p on p.id = s.usuario_id
  where lower(trim(p.nombre)) = lower(trim(p_usuario))
    and (s.bloqueada_hasta is null or s.bloqueada_hasta < now())
    and s.respuesta = extensions.crypt(lower(trim(p_respuesta)), s.respuesta);

  if coalesce(array_length(v_ids, 1), 0) <> 1 then
    -- No se lanza un error: así el fallo queda contado.
    update public.seguridad s
    set fallos = case when s.fallos >= 4 then 0 else s.fallos + 1 end,
        bloqueada_hasta = case when s.fallos >= 4 then now() + interval '1 hour' else s.bloqueada_hasta end
    from public.perfiles p
    where p.id = s.usuario_id and lower(trim(p.nombre)) = lower(trim(p_usuario));
    return null;
  end if;

  update auth.users set encrypted_password = extensions.crypt(p_nueva, extensions.gen_salt('bf', 10))
  where id = v_ids[1] returning email into v_correo;
  update public.seguridad set fallos = 0, bloqueada_hasta = null where usuario_id = v_ids[1];
  return v_correo;
end $$;

revoke execute on function public.guardar_pregunta(text, text), public.preguntas_de(text),
  public.recuperar_clave(text, text, text) from public, anon, authenticated;
grant execute on function public.guardar_pregunta(text, text) to authenticated;
grant execute on function public.preguntas_de(text), public.recuperar_clave(text, text, text) to anon, authenticated;
