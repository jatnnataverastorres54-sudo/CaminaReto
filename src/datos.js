// Lecturas de Supabase que comparten varias pantallas.
import { t } from './idioma';
import { supabase } from './supabase';

const revisar = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export async function leerGrupos() {
  return revisar(
    await supabase.from('grupos').select('id, nombre, codigo, miembros (usuario_id, perfiles (nombre, avatar))').order('creado_en')
  );
}

export const nombreDe = (grupo, id, usuarioId) => {
  if (id === usuarioId) return t('Tú');
  return grupo.miembros.find((m) => m.usuario_id === id)?.perfiles?.nombre ?? t('Alguien que salió');
};

export async function leerSemana(grupoId) {
  const semana = revisar(await supabase.rpc('asegurar_semana', { p_grupo: grupoId }));
  const posiciones = revisar(await supabase.rpc('posiciones', { p_semana: semana.id }));
  posiciones.sort((a, b) => a.puesto - b.puesto);
  return { semana, posiciones };
}

export async function leerPremio(semanaId) {
  const [opciones, votos] = await Promise.all([
    supabase.from('opciones_premio').select('id, texto').eq('semana_id', semanaId),
    supabase.from('votos').select('usuario_id, opcion_id').eq('semana_id', semanaId),
  ]);
  return { opciones: revisar(opciones), votos: revisar(votos) };
}

export async function leerModo(grupoId, inicio) {
  return revisar(await supabase.from('semanas').select('modo').eq('grupo_id', grupoId).eq('inicio', inicio).maybeSingle())?.modo;
}

export async function leerHistorial(grupoId) {
  return revisar(
    await supabase
      .from('semanas')
      .select('id, inicio, dias, modo, premio, ganador_id, perdedor_id, cumplida_en, cerrada_en, foto_en, resultados (usuario_id, pasos, puesto), opciones_premio (texto)')
      .eq('grupo_id', grupoId)
      .not('cerrada_en', 'is', null)
      .order('inicio', { ascending: false })
      .limit(30)
  );
}

export async function leerMiNombre(usuarioId) {
  return revisar(await supabase.from('perfiles').select('nombre').eq('id', usuarioId).single()).nombre;
}

export async function leerMiAvatar(usuarioId) {
  return revisar(await supabase.from('perfiles').select('avatar').eq('id', usuarioId).single()).avatar;
}

// Cuánto durará el próximo reto del grupo, en días.
export async function leerDuracion(grupoId) {
  return revisar(await supabase.from('grupos').select('dias').eq('id', grupoId).single()).dias;
}

// Las frases de un reto, las más nuevas primero.
export async function leerPullas(semanaId) {
  return revisar(
    await supabase.from('pullas').select('de_id, para_id, fecha, frase, texto').eq('semana_id', semanaId).order('fecha', { ascending: false })
  );
}

// Los pasos por día del grupo en los últimos 90 días y el mejor día de todos.
export async function leerDiasDelGrupo(ids, desde) {
  const [recientes, mejor] = await Promise.all([
    supabase.from('pasos_diarios').select('usuario_id, fecha, pasos').in('usuario_id', ids).gte('fecha', desde).order('fecha', { ascending: false }),
    supabase.from('pasos_diarios').select('usuario_id, fecha, pasos').in('usuario_id', ids).order('pasos', { ascending: false }).limit(1),
  ]);
  return { recientes: revisar(recientes), mejorDia: revisar(mejor)[0] ?? null };
}
