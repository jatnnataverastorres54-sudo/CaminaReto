// La semana en curso: carrera o tabla, y el anuncio del resultado anterior.
import { t } from '../idioma';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { diasQueQuedan } from '../calculos';
import Carrera from '../Carrera';
import Duelos from '../Duelos';
import { leerHistorial, leerSemana, nombreDe } from '../datos';
import { mensajeDeError } from '../errores';
import { FRASES } from '../frases';
import Pullas, { usePullas } from '../Pullas';
import { Aviso, Boton, Opciones, Pantalla, Suave, Tarjeta, Titulo, color, letra } from '../ui';
import Resultado from './Resultado';
import Retar from './Retar';
import Volando from '../Volando';

export const MODOS = {
  ganador: 'lo escoge quien gane',
  ruleta: 'lo decide la ruleta',
  votacion: 'se decide por votación',
  perdedor: 'lo elige quien pierda',
};

export default function Reto({ usuarioId, grupo, selector, guardado }) {
  const [datos, setDatos] = useState(null);
  const [vista, setVista] = useState('carrera');
  const [anuncio, setAnuncio] = useState(null);
  const [retando, setRetando] = useState(false);
  const [volando, setVolando] = useState(null); // la burla que va subiendo
  const [enviadas, setEnviadas] = useState(0);
  const pagina = useRef(null);

  // Sube a la carrera para ver dónde queda la burla.
  const alEnviar = (texto) => {
    setVista('carrera');
    setVolando(texto);
    pagina.current?.scrollTo({ y: 0, animated: true });
  };
  const alLlegar = useCallback(() => {
    setVolando(null);
    setEnviadas((n) => n + 1);
  }, []);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const actual = await leerSemana(grupo.id);
      setDatos({ grupoId: grupo.id, ...actual });
      setError(null);
      // El último cierre se anuncia una sola vez, si fue hace menos de 7 días.
      const [ultima] = await leerHistorial(grupo.id);
      const reciente = ultima && Date.now() - new Date(ultima.cerrada_en) < 7 * 86400000;
      if (reciente && !(await AsyncStorage.getItem(`resultado:${ultima.id}`))) setAnuncio(ultima);
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }, [grupo.id]);

  useEffect(() => {
    cargar();
  }, [cargar, guardado]);

  // En vivo: cada 10 segundos se vuelven a leer las posiciones.
  useEffect(() => {
    let vigente = true;
    const reloj = setInterval(async () => {
      if (AppState.currentState !== 'active') return;
      try {
        const actual = await leerSemana(grupo.id);
        if (vigente) setDatos({ grupoId: grupo.id, ...actual });
      } catch {
        // Sin conexión: se queda lo último que se vio.
      }
    }, 10000);
    return () => {
      vigente = false;
      clearInterval(reloj);
    };
  }, [grupo.id]);

  const frases = usePullas(datos?.grupoId === grupo.id ? datos.semana.id : null, datos?.posiciones);

  if (anuncio) {
    return (
      <Resultado
        semana={anuncio}
        grupo={grupo}
        usuarioId={usuarioId}
        alSeguir={() => {
          AsyncStorage.setItem(`resultado:${anuncio.id}`, 'si').catch(() => {});
          setAnuncio(null);
        }}
      />
    );
  }

  if (retando) return <Retar grupo={grupo} usuarioId={usuarioId} alTerminar={() => setRetando(false)} />;

  const actual = datos?.grupoId === grupo.id ? datos : null;
  const corredores =
    actual?.posiciones.map((p) => ({
      id: p.usuario_id,
      nombre: nombreDe(grupo, p.usuario_id, usuarioId),
      pasos: p.pasos,
      puesto: p.puesto,
      avatar: grupo.miembros.find((m) => m.usuario_id === p.usuario_id)?.perfiles?.avatar,
    })) ?? [];
  const esperando = actual ? grupo.miembros.filter((m) => !actual.posiciones.some((p) => p.usuario_id === m.usuario_id)) : [];
  const quedan = actual ? diasQueQuedan(actual.semana.inicio, actual.semana.dias ?? 7, new Date()) : null;
  // La burla más nueva de cada quien sale en el muñeco de quien la mandó.
  const globos = {};
  for (const p of frases.pullas) {
    const paraTi = p.para_id === usuarioId;
    globos[p.de_id] ??= {
      paraTi,
      titulo: `${paraTi ? t('Para ti') : t('Para {nombre}', { nombre: nombreDe(grupo, p.para_id, usuarioId) })}:`,
      texto: p.texto ?? t(FRASES[p.frase]),
    };
  }
  const mia = frases.pullas.find((p) => p.para_id === usuarioId);
  const ultimo = corredores.length ? corredores[corredores.length - 1].puesto : 0;

  return (
    <View style={{ flex: 1 }}>
    <Pantalla referencia={pagina}>
      {selector}
      <View style={estilos.encabezado}>
        <Titulo>{t('La carrera')}</Titulo>
        {actual && <Text style={estilos.quedan}>{quedan === 0 ? t('Último día') : t('Quedan {n} días', { n: quedan })}</Text>}
      </View>
      <Aviso>{error}</Aviso>
      {mia && (
        <View style={estilos.paraTi}>
          <Text style={estilos.paraTiTitulo}>
            💬 {t('Para ti')} · {t('de {nombre}', { nombre: nombreDe(grupo, mia.de_id, usuarioId) })}
          </Text>
          <Text style={estilos.paraTiTexto}>{mia.texto ?? t(FRASES[mia.frase])}</Text>
        </View>
      )}

      <Opciones opciones={[['carrera', t('Carrera')], ['tabla', t('Tabla')]]} valor={vista} alElegir={setVista} />

      {vista === 'carrera' && corredores.length > 0 && (
        <>
          <Carrera key={grupo.id} corredores={corredores} globos={globos} enfocar={enviadas ? usuarioId : (mia?.de_id ?? null)} vez={enviadas} />
          <Text style={estilos.vivo}>{t('● En vivo')}</Text>
          <Suave style={{ textAlign: 'center', fontSize: 14 }}>{t('Desliza con el dedo para ver a los demás')}</Suave>
        </>
      )}

      {vista === 'tabla' &&
        corredores.map((c) => {
          const primero = c.puesto === 1 && c.pasos > 0;
          const paga = corredores.length > 1 && c.puesto === ultimo && !primero && c.puesto > 1;
          return (
            <View
              key={c.id}
              style={[estilos.fila, primero && { backgroundColor: color.dorado }, paga && { backgroundColor: color.coral }, c.id === usuarioId && estilos.mia]}
            >
              <Text style={estilos.puesto}>{c.puesto}</Text>
              <View style={{ flex: 1 }}>
                <Text style={estilos.nombre}>{c.nombre}</Text>
                {primero && <Text style={estilos.nota}>{t('Va ganando')}</Text>}
                {paga && <Text style={[estilos.nota, { color: color.coralOscuro }]}>{t('Por ahora paga')}</Text>}
              </View>
              <Text style={estilos.nombre}>{c.pasos}</Text>
            </View>
          );
        })}

      {esperando.length > 0 && (
        <Suave style={{ fontSize: 14 }}>
          {t('Compiten desde el próximo reto: {nombres}', { nombres: esperando.map((m) => m.perfiles?.nombre).join(', ') })}
        </Suave>
      )}

      {actual && (
        <Pullas {...frases} posiciones={actual.posiciones} grupo={grupo} usuarioId={usuarioId} alEnviar={alEnviar} />
      )}

      <Duelos grupo={grupo} usuarioId={usuarioId} posiciones={actual?.posiciones} alRetar={() => setRetando(true)} />

      {actual && (
        <Tarjeta>
          <Text style={estilos.nombre}>{t('Premio: {modo}', { modo: t(MODOS[actual.semana.modo]) })}</Text>
          {corredores.length < 2 && <Suave style={{ fontSize: 14 }}>{t('Hace falta al menos un rival para que alguien pague.')}</Suave>}
        </Tarjeta>
      )}
      <Boton tipo="enlace" texto={t('Actualizar')} onPress={cargar} />
    </Pantalla>
    {volando && <Volando texto={volando} alLlegar={alLlegar} />}
    </View>
  );
}

const estilos = StyleSheet.create({
  encabezado: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  quedan: { fontFamily: letra.extra, fontSize: 13, color: color.doradoOscuro, backgroundColor: color.dorado, borderRadius: 14, overflow: 'hidden', paddingHorizontal: 12, paddingVertical: 6 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 14, borderWidth: 2, borderColor: 'transparent' },
  mia: { borderColor: color.verde },
  puesto: { fontFamily: letra.negra, fontSize: 17, width: 26, color: color.suave },
  nombre: { fontFamily: letra.negra, fontSize: 17, color: color.texto },
  paraTi: { backgroundColor: color.coralOscuro, borderRadius: 20, padding: 16, gap: 4 },
  paraTiTitulo: { fontFamily: letra.negra, fontSize: 14, color: '#FFD45C' },
  paraTiTexto: { fontFamily: letra.negra, fontSize: 19, color: '#FFFFFF' },
  vivo: { fontFamily: letra.negra, fontSize: 14, color: color.coralOscuro, textAlign: 'center' },
  nota: { fontFamily: letra.fuerte, fontSize: 13, color: color.doradoOscuro },
});
