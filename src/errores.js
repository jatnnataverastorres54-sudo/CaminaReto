// Pasa los errores de Supabase a algo que se entienda.
import { t } from './idioma';

const MENSAJES = [
  [/perfiles_nombre_unico/i, 'Ese nombre ya está en uso. Elige otro.'],
  [/mis_amigos|ultimos_mensajes|buscar_personas|mandar_mensaje|pedir_amistad|responder_amistad|quitar_amigo|public\.mensajes/i, 'Falta ejecutar supabase/fase9.sql en Supabase.'],
  [/solo para quien va de último/i, 'Falta ejecutar supabase/fase8.sql en Supabase.'],
  [/pullas\.texto|p_texto|column .?texto/i, 'Falta ejecutar supabase/fase7.sql en Supabase.'],
  [/leer_duelos|crear_duelo|responder_duelo|foto_en|guardar_foto|bucket not found/i, 'Falta ejecutar supabase/fase5-bloque4.sql en Supabase.'],
  [/public\.pullas|mandar_pulla/i, 'Falta ejecutar supabase/fase5-pullas.sql en Supabase.'],
  [/\.dias does not exist|elegir_duracion/i, 'Falta ejecutar supabase/fase5.sql en Supabase.'],
  [/guardar_pregunta|preguntas_de|recuperar_clave/i, 'Falta ejecutar supabase/fase5-pregunta.sql en Supabase.'],
  [/different from the old/i, 'La contraseña nueva debe ser distinta de la anterior.'],
  [/avatar|asegurar_semana/i, 'Falta ejecutar supabase/fase4.sql en Supabase.'],
  [/invalid login credentials/i, 'El correo o la contraseña no coinciden.'],
  [/already registered/i, 'Ese correo ya tiene cuenta. Entra con él.'],
  [/password should be at least/i, 'La contraseña es muy corta.'],
  [/invalid.*email|email.*invalid/i, 'Ese correo no es válido.'],
  [/email not confirmed/i, 'La cuenta está sin confirmar. Avisa a quien administra la app.'],
  [/email.*(disabled|not enabled)|signups? (are )?(disabled|not allowed)/i, 'El registro está apagado en el servidor.'],
  [/rate limit/i, 'Demasiados intentos. Espera un rato y vuelve a probar.'],
  [/network|fetch/i, 'No hay conexión. Revisa tu internet.'],
];

export function mensajeDeError(error) {
  const texto = error?.message ?? String(error);
  return t(MENSAJES.find(([patron]) => patron.test(texto))?.[1] ?? texto);
}
