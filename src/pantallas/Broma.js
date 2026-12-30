// Broma de bienvenida: no cobra nada ni pide datos de pago.
import { t } from '../idioma';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Boton, Pantalla, Suave, Titulo, color, letra } from '../ui';

const PLANES = [
  { id: 'pasito', titulo: 'Pasito', detalle: 'Camina, pero sin presumir', precio: 'RD$99' },
  { id: 'caminante', titulo: 'Caminante', detalle: 'Derecho a burlarte del último', precio: 'RD$199' },
  { id: 'maraton', titulo: 'Maratonista', detalle: 'Excusas ilimitadas', precio: 'RD$499' },
];

function Cara({ triste }) {
  return triste ? (
    <Svg width={150} height={150} viewBox="0 0 150 150">
      <Circle cx="75" cy="75" r="68" fill={color.coral} />
      <Circle cx="52" cy="62" r="8" fill={color.coralOscuro} />
      <Circle cx="98" cy="62" r="8" fill={color.coralOscuro} />
      <Path d="M46 108 Q75 82 104 108" fill="none" stroke={color.coralOscuro} strokeWidth="8" strokeLinecap="round" />
      <Path d="M104 74 C114 88 114 96 105 96 C96 96 96 88 104 74 Z" fill={color.azul} />
    </Svg>
  ) : (
    <Svg width={150} height={150} viewBox="0 0 150 150">
      <Circle cx="75" cy="75" r="68" fill={color.dorado} />
      <Path d="M40 62 Q52 50 64 62 M86 62 Q98 50 110 62" fill="none" stroke={color.doradoOscuro} strokeWidth="8" strokeLinecap="round" />
      <Path d="M42 88 H108 C104 112 90 120 75 120 C60 120 46 112 42 88 Z" fill={color.doradoOscuro} />
    </Svg>
  );
}

export default function Broma({ nombre, alTerminar }) {
  const [paso, setPaso] = useState('planes');
  const [plan, setPlan] = useState('caminante');

  if (paso !== 'planes') {
    const omitio = paso === 'omitio';
    return (
      <Pantalla>
        <View style={estilos.centro}>
          <Cara triste={omitio} />
          <Titulo style={{ textAlign: 'center' }}>
            {omitio ? t('Diablo, qué tacaño tú eres, {nombre}', { nombre }) : t("Era relajando, muchacho, sigue pa'llá")}
          </Titulo>
          <Suave>{t(omitio ? 'Era una broma 😜' : 'No se te cobró nada.')}</Suave>
        </View>
        <Boton texto={t('Seguir')} onPress={alTerminar} />
      </Pantalla>
    );
  }

  return (
    <Pantalla>
      <View>
        <Titulo style={{ textAlign: 'center' }}>{t('Elige tu plan')}</Titulo>
        <Suave style={{ textAlign: 'center' }}>{t('Para seguir caminando como se debe')}</Suave>
      </View>
      {PLANES.map((p) => (
        <Pressable
          key={p.id}
          accessibilityRole="button"
          accessibilityState={{ selected: p.id === plan }}
          onPress={() => setPlan(p.id)}
          style={[estilos.plan, p.id === plan && estilos.elegido]}
        >
          <View style={{ flex: 1 }}>
            <Text style={estilos.nombre}>{t(p.titulo)}</Text>
            <Suave style={{ fontSize: 14 }}>{t(p.detalle)}</Suave>
          </View>
          <Text style={estilos.nombre}>{p.precio}</Text>
        </Pressable>
      ))}
      <View style={{ flex: 1 }} />
      <Boton texto={t('Pagar')} onPress={() => setPaso('pago')} />
      <Boton tipo="enlace" texto={t('Omitir por ahora')} onPress={() => setPaso('omitio')} />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#FFFFFF' },
  elegido: { borderColor: color.verde, backgroundColor: color.verdeClaro },
  nombre: { fontFamily: letra.negra, fontSize: 19, color: color.texto },
});
