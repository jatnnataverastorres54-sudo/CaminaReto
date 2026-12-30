// La pista: cada quien avanza según sus pasos. Se desliza con el dedo.
import { memo, useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { avatarDe } from './avatar';
import Corredor, { useZancada } from './Corredor';
import { letra } from './ui';

const ANCHO = 1200;
const CIELO = 130;
const CARRIL = 116;

const Paisaje = memo(function Paisaje({ carriles }) {
  const alto = carriles * CARRIL + 10;
  return (
    <>
      <Svg width={ANCHO} height={CIELO} viewBox="0 40 1200 130" preserveAspectRatio="none">
        <Rect x="0" y="40" width="1200" height="130" fill="#BFE3F5" />
        <Circle cx="1040" cy="74" r="22" fill="#FFD45C" />
        <G fill="#FFFFFF">
          <Ellipse cx="150" cy="70" rx="46" ry="14" />
          <Ellipse cx="620" cy="84" rx="52" ry="13" />
          <Ellipse cx="900" cy="64" rx="40" ry="12" />
        </G>
        <Path d="M0 170V112H60V134H110V90H160V124H230V104H280V170ZM420 170V118H480V84H530V128H600V104H650V170ZM840 170V108H900V126H960V82H1010V122H1090V170Z" fill="#8FB9D1" />
        <Path d="M0 170 Q90 126 190 152 T420 144 T660 154 T900 142 T1200 148 V170Z" fill="#5FA873" />
        <G fill="#2E7D50">
          <Circle cx="70" cy="146" r="18" />
          <Circle cx="345" cy="140" r="22" />
          <Circle cx="740" cy="144" r="19" />
          <Circle cx="1100" cy="142" r="21" />
        </G>
      </Svg>
      <View style={{ height: alto, backgroundColor: '#C9714A' }}>
        {Array.from({ length: carriles }, (_, i) => (
          <View key={i} style={[estilos.linea, { top: (i + 1) * CARRIL }]} />
        ))}
        <Svg width={36} height={alto} style={estilos.meta}>
          {Array.from({ length: Math.ceil(alto / 18) * 2 }, (_, i) => (
            <Rect key={i} x={(i % 2) * 18} y={Math.floor(i / 2) * 18} width="18" height="18" fill={(i + Math.floor(i / 2)) % 2 ? '#1C2B24' : '#FFFFFF'} />
          ))}
        </Svg>
      </View>
    </>
  );
});

// Cada muñeco se desliza solo hasta su nuevo sitio cuando cambian los pasos o el orden.
function Corriendo({ corredor, x, carril, fase }) {
  const [sitio] = useState(() => new Animated.ValueXY({ x: 0, y: carril * CARRIL }));

  useEffect(() => {
    Animated.timing(sitio, { toValue: { x, y: carril * CARRIL }, duration: 2000, useNativeDriver: true }).start();
  }, [sitio, x, carril]);

  return (
    <Animated.View
      accessible
      accessibilityLabel={`${corredor.nombre}: ${corredor.pasos} pasos`}
      style={[estilos.corredor, { transform: sitio.getTranslateTransform() }]}
    >
      <Text style={estilos.cartel} numberOfLines={1}>
        {corredor.nombre} · {corredor.pasos}
      </Text>
      <Corredor avatar={avatarDe(corredor.avatar, corredor.id)} fase={fase} ancho={66} corona={carril === 0 && corredor.pasos > 0} />
    </Animated.View>
  );
}

// `corredores`: [{ id, nombre, pasos, avatar }] ya ordenados de primero a último.
export default function Carrera({ corredores }) {
  const fase = useZancada();
  const pista = useRef(null);
  const yaSeMovio = useRef(false);
  const mayor = Math.max(1, ...corredores.map((c) => c.pasos));
  // Siempre en el mismo orden de dibujo, para que nadie salte al cambiar de puesto.
  const fijos = [...corredores].sort((a, b) => (a.id < b.id ? -1 : 1));

  return (
    <ScrollView
      ref={pista}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={estilos.marco}
      onContentSizeChange={() => {
        // Empieza mostrando a los líderes.
        if (yaSeMovio.current) return;
        yaSeMovio.current = true;
        pista.current?.scrollToEnd({ animated: false });
      }}
    >
      <View style={{ width: ANCHO }}>
        <Paisaje carriles={corredores.length} />
        {fijos.map((c, i) => (
          <Corriendo
            key={c.id}
            corredor={c}
            x={90 + (990 * c.pasos) / mayor - 70}
            carril={corredores.findIndex((o) => o.id === c.id)}
            fase={fase + i * 0.13}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  marco: { borderRadius: 20 },
  linea: { position: 'absolute', left: 0, width: ANCHO, height: 3, backgroundColor: '#F3D9C8' },
  meta: { position: 'absolute', right: 20, top: 0 },
  corredor: { position: 'absolute', left: 0, top: CIELO + 2, width: 140, alignItems: 'center' },
  cartel: { fontFamily: letra.negra, fontSize: 12, color: '#1C2B24', backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 8, overflow: 'hidden' },
});
