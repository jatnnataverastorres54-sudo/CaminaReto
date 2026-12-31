// Amigos, mensajes y lo que falta por leer.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { porLeer } from './calculos';
import { supabase } from './supabase';

const revisar = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export const leerAmigos = async () => revisar(await supabase.rpc('mis_amigos'));
export const buscarPersonas = async (texto) => revisar(await supabase.rpc('buscar_personas', { p_texto: texto }));
export const pedirAmistad = async (id) => revisar(await supabase.rpc('pedir_amistad', { p_para: id }));
export const responderAmistad = async (id, acepta) =>
  revisar(await supabase.rpc('responder_amistad', { p_de: id, p_acepta: acepta }));
export const quitarAmigo = async (id) => revisar(await supabase.rpc('quitar_amigo', { p_id: id }));

// `chat`: { grupoId } o { personaId }.
export const claveChat = (chat) => chat.grupoId ?? chat.personaId;

export async function leerMensajes(chat, usuarioId) {
  const consulta = supabase.from('mensajes').select('id, de_id, texto, creado_en').order('id', { ascending: false }).limit(100);
  const filtrada = chat.grupoId
    ? consulta.eq('grupo_id', chat.grupoId)
    : consulta.or(`and(de_id.eq.${usuarioId},para_id.eq.${chat.personaId}),and(de_id.eq.${chat.personaId},para_id.eq.${usuarioId})`);
  return revisar(await filtrada);
}

export const mandarMensaje = async (chat, texto) =>
  revisar(await supabase.rpc('mandar_mensaje', { p_texto: texto, p_grupo: chat.grupoId ?? null, p_para: chat.personaId ?? null }));

// Hasta dónde se ha leído cada conversación se guarda en el teléfono.
const clave = (usuarioId) => `leido:${usuarioId}`;
const leerVistos = async (usuarioId) => JSON.parse((await AsyncStorage.getItem(clave(usuarioId))) ?? '{}');

export async function marcarLeido(usuarioId, chat, mensajeId) {
  const vistos = await leerVistos(usuarioId);
  if (vistos[claveChat(chat)] >= mensajeId) return;
  await AsyncStorage.setItem(clave(usuarioId), JSON.stringify({ ...vistos, [claveChat(chat)]: mensajeId }));
}

// El último mensaje de cada conversación, por su clave, y cuáles están sin leer.
export async function resumenChats(usuarioId) {
  const [ultimos, vistos] = await Promise.all([supabase.rpc('ultimos_mensajes').then(revisar), leerVistos(usuarioId)]);
  return {
    ultimos: Object.fromEntries(ultimos.map((m) => [m.grupo_id ?? m.persona_id, m])),
    sinLeer: porLeer(ultimos, vistos, usuarioId),
  };
}
