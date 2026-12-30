// Retos 2 contra 2: leer, crear y contestar.
import { t } from './idioma';
import { nombreDe } from './datos';
import { supabase } from './supabase';

export async function leerDuelos(grupoId) {
  const { data, error } = await supabase.rpc('leer_duelos', { p_grupo: grupoId });
  if (error) throw error;
  return data;
}

export async function responderDuelo(dueloId, acepta) {
  const { error } = await supabase.rpc('responder_duelo', { p_duelo: dueloId, p_acepta: acepta });
  if (error) throw error;
}

// "Tú y Laura": si estás en la pareja, vas primero.
export function equipo(grupo, ids, usuarioId) {
  return [...ids]
    .sort((a, b) => (b === usuarioId) - (a === usuarioId))
    .map((id) => nombreDe(grupo, id, usuarioId))
    .join(t(' y '));
}

// ¿Falta que tú contestes este reto?
export const teToca = (duelo, usuarioId) =>
  duelo.estado === 'pendiente' && duelo.jugadores.includes(usuarioId) && !duelo.aceptaron.includes(usuarioId);
