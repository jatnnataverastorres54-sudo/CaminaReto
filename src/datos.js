// Lecturas de Supabase que comparten varias pantallas.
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
  if (id === usuarioId) return 'Tú';
  return grupo.miembros.find((m) => m.usuario_id === id)?.perfiles?.nombre ?? 'Alguien que salió';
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
      .select('id, inicio, dias, modo, premio, ganador_id, perdedor_id, cumplida_en, cerrada_en, resultados (usuario_id, pasos, puesto), opciones_premio (texto)')
      .eq('grupo_id', grupoId)
      .not('cerrada_en', 'is', null)
      .order('inicio', { ascending: false })
      .limit(30)
  );
}

export async function leerMiAvatar(usuarioId) {
  return revisar(await supabase.from('perfiles').select('avatar').eq('id', usuarioId).single()).avatar;
}

// Cuánto durará el próximo reto del grupo, en días.
export async function leerDuracion(grupoId) {
  return revisar(await supabase.from('grupos').select('dias').eq('id', grupoId).single()).dias;
}
