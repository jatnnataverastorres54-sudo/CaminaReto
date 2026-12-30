-- Fase final: cambiar la burla también avisa. Ejecutar una sola vez, después de fase5-avisos.sql.
create trigger al_cambiar_burla after update on public.pullas
  for each row when (old.frase is distinct from new.frase or old.para_id is distinct from new.para_id)
  execute function public.aviso_de_burla();
