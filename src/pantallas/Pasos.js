import { t } from '../idioma';
import { StyleSheet, Text, View } from 'react-native';
import { FUENTE } from '../pasos';
import { Aviso, Boton, Pantalla, Suave, Tarjeta, Titulo, color, letra } from '../ui';

const NOMBRES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export default function Pasos({ dias, error, cargando, guardado, sincronizar, encabezado }) {
  const hoy = dias?.[dias.length - 1];
  const total = dias?.reduce((suma, d) => suma + d.pasos, 0) ?? 0;
  const manuales = dias?.reduce((suma, d) => suma + d.manuales, 0) ?? 0;

  return (
    <Pantalla>
      {encabezado}
      <View>
        <Titulo>{t('Mis pasos')}</Titulo>
        <Suave>{t(FUENTE)}</Suave>
      </View>
      <Aviso>{error}</Aviso>

      {dias && (
        <>
          <View style={estilos.hoy}>
            <Text style={estilos.blanco}>{t('Tus pasos de hoy')}</Text>
            <Text style={estilos.grande}>{hoy.pasos}</Text>
            <Text style={estilos.blanco}>{t('Semana desde el lunes: {total}', { total })}</Text>
          </View>
          <Tarjeta>
            {dias.map((d) => (
              <View key={d.inicio.toISOString()} style={estilos.fila}>
                <Text style={estilos.texto}>
                  {t(NOMBRES[d.inicio.getDay()])} {d.inicio.getDate()}
                </Text>
                <Text style={estilos.texto}>{d.pasos}</Text>
              </View>
            ))}
          </Tarjeta>
          {manuales > 0 && <Suave>{t('No se contaron {n} pasos agregados a mano.', { n: manuales })}</Suave>}
        </>
      )}

      {guardado && (
        <Suave>{t('Sincronizado a las {hora}', { hora: guardado.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) })}</Suave>
      )}
      <Boton texto={t('Actualizar')} onPress={() => sincronizar(true)} ocupado={cargando} />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  hoy: { backgroundColor: color.verde, borderRadius: 24, padding: 20, gap: 4 },
  blanco: { fontFamily: letra.fuerte, fontSize: 15, color: '#FFFFFF' },
  grande: { fontFamily: letra.negra, fontSize: 56, color: '#FFFFFF' },
  fila: { flexDirection: 'row', justifyContent: 'space-between' },
  texto: { fontFamily: letra.fuerte, fontSize: 17, color: color.texto },
});
