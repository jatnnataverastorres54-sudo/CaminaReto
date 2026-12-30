// Quiénes están en el grupo y el código para invitar.
import { t } from '../idioma';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { leerSemana } from '../datos';
import { mensajeDeError } from '../errores';
import { Aviso, Boton, Pantalla, Tarjeta, color, letra } from '../ui';
import { compartirCodigo } from './Inicio';

export default function Gente({ usuarioId, grupo, selector }) {
  const [posiciones, setPosiciones] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    leerSemana(grupo.id)
      .then((d) => setPosiciones(d.posiciones))
      .catch((e) => setError(mensajeDeError(e)));
  }, [grupo.id]);

  const pasosDe = (id) => {
    if (!posiciones) return '';
    return posiciones.find((p) => p.usuario_id === id)?.pasos ?? t('Próximo reto');
  };

  return (
    <Pantalla>
      {selector}
      <Aviso>{error}</Aviso>
      <View style={estilos.invitar}>
        <Text style={estilos.nota}>{t('Código para invitar')}</Text>
        <Text selectable style={estilos.codigo}>{grupo.codigo}</Text>
        <Boton texto={t('Compartir código')} onPress={() => compartirCodigo(grupo)} />
      </View>
      <Tarjeta>
        {grupo.miembros.map((m) => (
          <View key={m.usuario_id} style={estilos.fila}>
            <Text style={estilos.texto}>
              {m.perfiles?.nombre}
              {m.usuario_id === usuarioId ? ` ${t('(tú)')}` : ''}
            </Text>
            <Text style={estilos.texto}>{pasosDe(m.usuario_id)}</Text>
          </View>
        ))}
      </Tarjeta>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  invitar: { backgroundColor: color.dorado, borderRadius: 24, padding: 20, gap: 8, alignItems: 'stretch' },
  nota: { fontFamily: letra.extra, fontSize: 13, color: color.doradoOscuro, textAlign: 'center' },
  codigo: { fontFamily: letra.negra, fontSize: 30, letterSpacing: 6, color: color.texto, textAlign: 'center' },
  fila: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  texto: { fontFamily: letra.fuerte, fontSize: 16, color: color.texto },
});
