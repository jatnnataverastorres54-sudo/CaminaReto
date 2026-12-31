// El muñeco que corre. `fase` (0 a 1) dice en qué punto de la zancada está.
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { angulos } from './avatar';

// Reloj de la zancada. Se queda quieto si el teléfono pide menos movimiento.
export function useZancada() {
  const [fase, setFase] = useState(0.1);
  useEffect(() => {
    let reloj;
    let montado = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reducir) => {
      if (montado && !reducir) reloj = setInterval(() => setFase((f) => (f + 0.1) % 1), 75);
    });
    return () => {
      montado = false;
      clearInterval(reloj);
    };
  }, []);
  return fase;
}

const GROSOR = { delgado: 0, medio: 3, grueso: 9 };
const giro = (grados, x, y) => `rotate(${grados.toFixed(1)} ${x} ${y})`;

function Pierna({ piel, grosor, angulo, zapato, detras }) {
  return (
    <G transform={giro(angulo.muslo, 39, 54)}>
      <Path d="M34.5 53 Q33 64 36.5 75 L41.5 75 Q45 63 43.5 53 Z" fill={piel} stroke={piel} strokeWidth={grosor / 2} strokeLinejoin="round" />
      <Path d="M34 52 H44 L44.5 65 L34 66 Z" fill="#232B36" stroke="#232B36" strokeWidth={grosor} strokeLinejoin="round" />
      <G transform={giro(angulo.rodilla, 39, 74)}>
        <Path d="M36.5 73 Q33.5 80 37 94 L40.5 94 Q43 82 41.5 73 Z" fill={piel} />
        <Path d="M37 89 H40.8 V95 H37 Z" fill="#FFFFFF" />
        <Path d="M35.5 93 Q40 92 43 95 L49 96.5 Q50 100 46 100 H36 Q34 97 35.5 93 Z" fill={zapato} />
        <Path d="M35.5 99 H48" stroke="#232B36" strokeWidth="1.6" />
      </G>
      {detras && <Path d="M34.5 53 Q33 64 36.5 75 L41.5 75 Q45 63 43.5 53 Z" fill="#000000" opacity="0.18" />}
    </G>
  );
}

function Brazo({ piel, color, angulo, detras }) {
  return (
    <G transform={giro(angulo, 43, 28)}>
      <Path d="M40 28 Q39 36 41 43 L45 43 Q47 35 46 28 Z" fill={piel} />
      <Path d="M39 26 Q43 23 47 27 L46.5 35 L39.5 35 Z" fill={color} />
      <G transform="rotate(-82 43 42)">
        <Path d="M40.8 41 Q40.5 49 41.8 55 L44.4 55 Q46 48 45.2 41 Z" fill={piel} />
        <Circle cx="43.2" cy="56.5" r="2.8" fill={piel} />
      </G>
      {detras && <Path d="M40 28 Q39 36 41 43 L45 43 Q47 35 46 28 Z" fill="#000000" opacity="0.2" />}
    </G>
  );
}

export default function Corredor({ avatar, fase, ancho = 78, corona = false }) {
  const { piel, pelo, ojos, color, peinado, cuerpo } = avatar;
  const grosor = GROSOR[cuerpo] ?? 3;
  const a = angulos(fase);
  const b = angulos(fase + 0.5);

  return (
    <Svg width={ancho} height={(ancho * 114) / 80} viewBox="0 -12 80 114">
      <Ellipse cx="41" cy="100" rx="22" ry="3.5" fill="#000000" opacity="0.22" />
      <Brazo piel={piel} color={color} angulo={b.hombro} detras />
      <Pierna piel={piel} grosor={grosor} angulo={b} zapato="#D5DBE3" detras />
      <Path d="M44 19 L48 21 L47 27 L42 26 Z" fill={piel} />
      <Path d="M40 24 Q46 22 49.5 28 Q52 34 46 40 Q43 46 44.5 55 L33.5 56 Q33 46 35.5 38 Q35 28 40 24 Z" fill={color} stroke={color} strokeWidth={grosor} strokeLinejoin="round" />
      <Path d="M40 24 Q35 28 35.5 38 Q33 46 33.5 56 L38 55.7 Q37 44 39 36 Q39 29 43 24 Z" fill="#000000" opacity="0.18" />
      <Path d="M33.5 52 L44.5 51.5 L45 57 L34 58 Z" fill="#232B36" stroke="#232B36" strokeWidth={grosor} strokeLinejoin="round" />
      <Pierna piel={piel} grosor={grosor} angulo={a} zapato="#FFFFFF" />
      {peinado === 'largo' && <Path d="M46 3 Q37 2 38 12 Q36 20 25 22 Q35 29 41 20 Z" fill={pelo} />}
      <Path d="M40 11 Q40 3 47 3 Q54 3.5 54.5 10 L56.5 14 L54.5 15 Q54.5 20 50 21.5 Q44 22 42 18 Z" fill={piel} />
      {(peinado === 'corto' || peinado === 'largo') && (
        <Path d="M39.5 14 Q37 2 47 2 Q55 2 55.5 9 Q50 6.5 46 8 Q45 12 43.5 15 Z" fill={pelo} />
      )}
      {peinado === 'rizado' &&
        [[41, 11], [40, 6], [44, 3], [49, 2.5], [53.5, 5]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r="4" fill={pelo} />)}
      <Ellipse cx="44" cy="13.5" rx="1.8" ry="2.6" fill={piel} stroke="#000000" strokeOpacity="0.25" strokeWidth="0.6" />
      <Ellipse cx="51" cy="11.5" rx="2.6" ry="2" fill="#FFFFFF" />
      <Circle cx="51.8" cy="11.5" r="1.6" fill={ojos} />
      <Circle cx="52.1" cy="11.5" r="0.7" fill="#0B0807" />
      <Path d="M49.5 9 L53.5 8.6" stroke={pelo} strokeWidth="1" strokeLinecap="round" />
      <Path d="M50 17.5 Q52 19.5 54 17" fill="none" stroke="#7A3B30" strokeWidth="1.1" strokeLinecap="round" />
      <Brazo piel={piel} color={color} angulo={a.hombro} />
      {corona && <Path d="M40 0 L41.5 -9 L45 -4 L48 -11 L51 -4 L54.5 -9 L55 0 Z" fill="#FFD45C" stroke="#7A5200" strokeWidth="1.2" />}
    </Svg>
  );
}
