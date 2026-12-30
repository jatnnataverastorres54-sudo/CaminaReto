-- Ejecutar después de esquema.sql: Supabase revisa cada hora si hay semanas por cerrar.
create extension if not exists pg_cron;
select cron.schedule('cerrar-semanas', '5 * * * *', 'select public.cerrar_semanas()');
