-- Nombres únicos, amigos y mensajes. Ejecutar una sola vez, después de fase8.sql.

---------------------------------------------------------------- Nombres únicos

-- Si ya hay nombres repetidos, la cuenta más vieja se lo queda y a las otras se les agrega un número.
do $$
declare r record; nuevo text; n integer;
begin
  for r in
    select id, nombre from (
      select p.id, p.nombre, row_number() over (partition by lower(trim(p.nombre)) order by u.created_at, p.id) as orden
      from public.perfiles p join auth.users u on u.id = p.id
    ) x where orden > 1
  loop
    n := 2;
    loop
      nuevo := left(trim(r.nombre), 26) || ' ' || n;
      exit when not exists (select 1 from public.perfiles where lower(trim(nombre)) = lower(nuevo));
      n := n + 1;
    end loop;
    update public.perfiles set nombre = nuevo where id = r.id;
  end loop;
end $$;

create unique index perfiles_nombre_unico on public.perfiles (lower(trim(nombre)));

-- Al crear una cuenta nunca se falla por el nombre: si alguien se adelantó, se le agrega un número.
create or replace function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare base text; nuevo text; n integer := 1;
begin
  base := left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'nombre'), ''), split_part(new.email, '@', 1)), 30);
  nuevo := base;
  loop
    begin
      insert into public.perfiles (id, nombre) values (new.id, nuevo);
      return new;
    exception when unique_violation then
      n := n + 1;
      nuevo := left(base, 26) || ' ' || n;
    end;
  end loop;
end $$;

create function public.nombre_libre(p_nombre text) returns boolean
language sql stable security definer set search_path = '' as
$$ select not exists (select 1 from public.perfiles
     where lower(trim(nombre)) = lower(trim(p_nombre)) and id is distinct from auth.uid()) $$;

---------------------------------------------------------------- Amigos

create table public.amistades (
  de_id uuid not null references public.perfiles on delete cascade,
  para_id uuid not null references public.perfiles on delete cascade,
  aceptada boolean not null default false,
  creada_en timestamptz not null default now(),
  primary key (de_id, para_id),
  check (de_id <> para_id)
);
-- Una sola fila por pareja, la pida quien la pida.
create unique index amistad_por_pareja on public.amistades (least(de_id, para_id), greatest(de_id, para_id));
alter table public.amistades enable row level security;
revoke all on public.amistades from anon, authenticated;

create function public.son_amigos(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.amistades
     where aceptada and ((de_id = a and para_id = b) or (de_id = b and para_id = a))) $$;

create function public.buscar_personas(p_texto text)
returns table (id uuid, nombre text, avatar jsonb, estado text)
language sql stable security definer set search_path = '' as
$$ select p.id, p.nombre, p.avatar::jsonb,
     case when a.de_id is null then 'nada' when a.aceptada then 'amigo'
          when a.de_id = auth.uid() then 'enviada' else 'recibida' end
   from public.perfiles p
   left join public.amistades a
     on (a.de_id = auth.uid() and a.para_id = p.id) or (a.para_id = auth.uid() and a.de_id = p.id)
   where auth.uid() is not null and p.id <> auth.uid()
     and char_length(trim(p_texto)) >= 2 and strpos(lower(p.nombre), lower(trim(p_texto))) > 0
   order by strpos(lower(p.nombre), lower(trim(p_texto))), p.nombre
   limit 20 $$;

create function public.mis_amigos()
returns table (id uuid, nombre text, avatar jsonb, estado text)
language sql stable security definer set search_path = '' as
$$ select p.id, p.nombre, p.avatar::jsonb,
     case when a.aceptada then 'amigo' when a.de_id = auth.uid() then 'enviada' else 'recibida' end
   from public.amistades a
   join public.perfiles p on p.id = case when a.de_id = auth.uid() then a.para_id else a.de_id end
   where a.de_id = auth.uid() or a.para_id = auth.uid()
   order by p.nombre $$;

create function public.pedir_amistad(p_para uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare quien text;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  if p_para = auth.uid() or not exists (select 1 from public.perfiles where id = p_para)
  then raise exception 'No se encontró a esa persona'; end if;
  select nombre into quien from public.perfiles where id = auth.uid();

  -- Si esa persona ya te la había pedido, quedan como amigos.
  update public.amistades set aceptada = true where de_id = p_para and para_id = auth.uid() and not aceptada;
  if found then
    insert into public.cola_avisos (usuario_id, titulo_es, cuerpo_es, titulo_en, cuerpo_en)
    values (p_para, '🤝 Ya son amigos', quien || ' aceptó tu solicitud', '🤝 You are now friends', quien || ' accepted your request');
    return;
  end if;

  insert into public.amistades (de_id, para_id) values (auth.uid(), p_para) on conflict do nothing;
  if found then
    insert into public.cola_avisos (usuario_id, titulo_es, cuerpo_es, titulo_en, cuerpo_en)
    values (p_para, '👋 Solicitud de amistad', quien || ' quiere ser tu amigo en Pasly',
            '👋 Friend request', quien || ' wants to be your friend on Pasly');
  end if;
end $$;

create function public.responder_amistad(p_de uuid, p_acepta boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_acepta then
    if exists (select 1 from public.amistades where de_id = p_de and para_id = auth.uid() and not aceptada)
    then perform public.pedir_amistad(p_de); end if;
  else
    delete from public.amistades where de_id = p_de and para_id = auth.uid() and not aceptada;
  end if;
end $$;

-- Sirve para quitar un amigo y para retirar una solicitud.
create function public.quitar_amigo(p_id uuid) returns void
language sql security definer set search_path = '' as
$$ delete from public.amistades
   where (de_id = auth.uid() and para_id = p_id) or (para_id = auth.uid() and de_id = p_id) $$;

---------------------------------------------------------------- Mensajes

create table public.mensajes (
  id bigint generated always as identity primary key,
  de_id uuid not null references public.perfiles on delete cascade,
  grupo_id uuid references public.grupos on delete cascade,
  para_id uuid references public.perfiles on delete cascade,
  texto text not null check (char_length(texto) between 1 and 500),
  creado_en timestamptz not null default now(),
  check ((grupo_id is null) <> (para_id is null))
);
create index on public.mensajes (grupo_id, id desc);
create index on public.mensajes (para_id, de_id, id desc);
create index on public.mensajes (de_id, creado_en desc);
alter table public.mensajes enable row level security;
revoke all on public.mensajes from anon, authenticated;
grant select on public.mensajes to authenticated;
-- De grupo los ven sus miembros; los personales, solo las dos personas. Se escriben con mandar_mensaje.
create policy ver on public.mensajes for select to authenticated using (
  case when grupo_id is not null then public.es_miembro(grupo_id)
       else de_id = auth.uid() or para_id = auth.uid() end);

create function public.mandar_mensaje(p_texto text, p_grupo uuid default null, p_para uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare limpio text := trim(p_texto); quien text; nombre_grupo text; corto text;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  if coalesce(char_length(limpio), 0) not between 1 and 500 then raise exception 'El mensaje debe tener entre 1 y 500 letras'; end if;
  if (p_grupo is null) = (p_para is null) then raise exception 'Elige a quién escribirle'; end if;
  if p_grupo is not null and not public.es_miembro(p_grupo) then raise exception 'No eres de este grupo'; end if;
  if p_para is not null and not public.son_amigos(auth.uid(), p_para) then raise exception 'Solo puedes escribirle a tus amigos'; end if;
  if (select count(*) from public.mensajes where de_id = auth.uid() and creado_en > now() - interval '1 minute') >= 30
  then raise exception 'Vas muy rápido. Espera un momento'; end if;

  insert into public.mensajes (de_id, grupo_id, para_id, texto) values (auth.uid(), p_grupo, p_para, limpio);

  select nombre into quien from public.perfiles where id = auth.uid();
  corto := case when char_length(limpio) > 100 then left(limpio, 100) || '…' else limpio end;
  if p_grupo is null then
    insert into public.cola_avisos (usuario_id, titulo_es, cuerpo_es, titulo_en, cuerpo_en)
    values (p_para, '💬 ' || quien, corto, '💬 ' || quien, corto);
  else
    select nombre into nombre_grupo from public.grupos where id = p_grupo;
    insert into public.cola_avisos (usuario_id, titulo_es, cuerpo_es, titulo_en, cuerpo_en)
    select m.usuario_id, '💬 ' || nombre_grupo, quien || ': ' || corto, '💬 ' || nombre_grupo, quien || ': ' || corto
    from public.miembros m where m.grupo_id = p_grupo and m.usuario_id <> auth.uid();
  end if;
end $$;

-- El último mensaje de cada conversación tuya.
create function public.ultimos_mensajes()
returns table (grupo_id uuid, persona_id uuid, id bigint, de_id uuid, texto text)
language sql stable security definer set search_path = '' as
$$ select distinct on (x.grupo_id, x.persona_id) x.grupo_id, x.persona_id, x.id, x.de_id, x.texto
   from (
     select m.grupo_id, null::uuid as persona_id, m.id, m.de_id, m.texto
     from public.mensajes m join public.miembros g on g.grupo_id = m.grupo_id and g.usuario_id = auth.uid()
     union all
     select null::uuid, case when m.de_id = auth.uid() then m.para_id else m.de_id end, m.id, m.de_id, m.texto
     from public.mensajes m where m.grupo_id is null and (m.de_id = auth.uid() or m.para_id = auth.uid())
   ) x
   order by x.grupo_id, x.persona_id, x.id desc $$;

revoke execute on function public.nombre_libre(text), public.son_amigos(uuid, uuid), public.buscar_personas(text),
  public.mis_amigos(), public.pedir_amistad(uuid), public.responder_amistad(uuid, boolean), public.quitar_amigo(uuid),
  public.mandar_mensaje(text, uuid, uuid), public.ultimos_mensajes() from public, anon, authenticated;
grant execute on function public.nombre_libre(text) to anon, authenticated;
grant execute on function public.buscar_personas(text), public.mis_amigos(), public.pedir_amistad(uuid),
  public.responder_amistad(uuid, boolean), public.quitar_amigo(uuid), public.mandar_mensaje(text, uuid, uuid),
  public.ultimos_mensajes() to authenticated;
