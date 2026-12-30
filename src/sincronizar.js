// Lee los pasos del teléfono y guarda en Supabase los días que hayan subido.
import { t } from './idioma';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { diasASincronizar, fechaTexto, inicioDeSemana, porGuardar } from './calculos';
import { mensajeDeError } from './errores';
import { leerDias } from './pasos';
import { supabase } from './supabase';

async function guardar(dias, usuarioId) {
  const { data, error } = await supabase
    .from('pasos_diarios')
    .select('fecha, pasos')
    .eq('usuario_id', usuarioId)
    .gte('fecha', fechaTexto(dias[0].inicio));
  if (error) throw error;

  const filas = porGuardar(dias, data, usuarioId);
  if (!filas.length) return;
  const ahora = new Date().toISOString();
  const respuesta = await supabase
    .from('pasos_diarios')
    .upsert(filas.map((f) => ({ ...f, actualizado_en: ahora })), { onConflict: 'usuario_id,fecha' });
  if (respuesta.error) throw respuesta.error;
}

export function useSincronizacion(usuarioId) {
  const [dias, setDias] = useState(null); // los de la semana actual
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardado, setGuardado] = useState(null); // hora de la última vez que salió bien
  const ocupado = useRef(false);

  const sincronizar = useCallback(
    async (pedirPermiso, callado) => {
      if (ocupado.current) return;
      ocupado.current = true;
      // En las subidas automáticas no se enseña "Un momento".
      if (!callado) setCargando(true);
      try {
        const leidos = await leerDias({ dias: diasASincronizar(new Date()), pedirPermiso });
        const lunes = inicioDeSemana(new Date());
        setDias(leidos.filter((d) => d.inicio >= lunes));
        setError(null);
        try {
          await guardar(leidos, usuarioId);
          setGuardado(new Date());
        } catch (e) {
          setError(`${t('No se pudieron guardar tus pasos.')} ${mensajeDeError(e)}`);
        }
      } catch (e) {
        setError(e.message);
      } finally {
        ocupado.current = false;
        setCargando(false);
      }
    },
    [usuarioId]
  );

  useEffect(() => {
    sincronizar(true);
    // Carrera en vivo: con la app abierta, los pasos se suben cada 30 segundos.
    const reloj = setInterval(() => {
      if (AppState.currentState === 'active') sincronizar(false, true);
    }, 30000);
    // Al volver a la app se sincroniza otra vez, sin volver a pedir permiso.
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') sincronizar(false);
    });
    return () => {
      clearInterval(reloj);
      suscripcion.remove();
    };
  }, [sincronizar]);

  return { dias, error, cargando, guardado, sincronizar };
}
