// Anuncio de cómo terminó una semana.
import { t } from '../idioma';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { rangoSemana } from '../calculos';
import { nombreDe } from '../datos';
import { Boton, Pantalla, color, letra } from '../ui';

// Va pasando las opciones, cada vez más despacio, hasta caer en la que ya sorteó el servidor.
function Ruleta({ opciones, premio }) {
  const [paso, setPaso] = useState(0);
  const total = 18;
  useEffect(() => {
    if (paso >= total) return;
    const espera = setTimeout(() => setPaso(paso + 1), 60 + paso * 14);
    return () => clearTimeout(espera);
  }, [paso]);
  const texto = paso >= total ? premio : opciones[paso % opciones.length];
  return <Text style={[estilos.premio, paso < total && { color: color.suave }]}>{texto}</Text>;
}

export default function Resultado({ semana, grupo, usuarioId, alSeguir }) {
  const nombre = (id) => nombreDe(grupo, id, usuarioId);
  const ganador = semana.resultados.find((r) => r.usuario_id === semana.ganador_id);
  const mio = semana.resultados.find((r) => r.usuario_id === usuarioId);
  const opciones = semana.opciones_premio.map((o) => o.texto);

  return (
    <Pantalla>
      <View style={estilos.caja}>
        <Text style={estilos.fecha}>{t('Reto del {fechas}', { fechas: rangoSemana(semana.inicio, semana.dias) })}</Text>
        <Text style={estilos.titulo}>
          {!semana.ganador_id ? t('¡Empate!') : semana.ganador_id === usuarioId ? t('¡Ganaste!') : t('¡Ganó {nombre}!', { nombre: nombre(semana.ganador_id) })}
        </Text>
        {ganador && <Text style={estilos.pasos}>{t('{n} pasos', { n: ganador.pasos })}</Text>}

        <View style={estilos.tarjeta}>
          {semana.perdedor_id ? (
            <>
              <Text style={estilos.invita}>{t('Esta vez invita')}</Text>
              <Text style={estilos.quien}>{nombre(semana.perdedor_id)}</Text>
              {semana.modo === 'ruleta' && semana.premio && opciones.length > 1 ? (
                <Ruleta opciones={opciones} premio={semana.premio} />
              ) : (
                <Text style={estilos.premio}>{semana.premio ?? t('Premio por escoger')}</Text>
              )}
            </>
          ) : (
            <Text style={estilos.premio}>{t('Esta vez nadie paga.')}</Text>
          )}
        </View>
        {mio && <Text style={estilos.fecha}>{t('Quedaste {puesto}.º con {pasos} pasos.', { puesto: mio.puesto, pasos: mio.pasos })}</Text>}
      </View>
      <Boton texto={t('Seguir')} onPress={alSeguir} />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  caja: { flexGrow: 1, backgroundColor: '#145234', borderRadius: 28, padding: 24, gap: 14, alignItems: 'center', justifyContent: 'center' },
  fecha: { fontFamily: letra.extra, fontSize: 15, color: '#CDE9D8', textAlign: 'center' },
  titulo: { fontFamily: letra.negra, fontSize: 34, color: '#FFFFFF', textAlign: 'center' },
  pasos: { fontFamily: letra.extra, fontSize: 18, color: '#FFD45C' },
  tarjeta: { alignSelf: 'stretch', backgroundColor: '#FFFFFF', borderRadius: 24, padding: 20, gap: 8, alignItems: 'center' },
  invita: { fontFamily: letra.extra, fontSize: 14, color: color.coralOscuro },
  quien: { fontFamily: letra.negra, fontSize: 26, color: color.texto },
  premio: { fontFamily: letra.negra, fontSize: 20, color: color.texto, textAlign: 'center' },
});
