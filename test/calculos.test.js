import test from 'node:test';
import assert from 'node:assert/strict';
import { porLeer, horaDeMensaje, esMasNueva, marcaDePulla, pullaSinVer, ventajaDelSiguiente, resumen, rachaDeDias, mejorReto, medallas, circulos, etiqueta, diasASincronizar, diasDeLaSemana, diasQueQuedan, avisosDelReto, sumarDias, inicioDeSemana, porGuardar, rangoSemana, sumarPorDia, teAcabanDePasar, vanDelante } from '../src/calculos.js';
import { angulos, avatarDe } from '../src/avatar.js';

test('la semana empieza el lunes, también cuando hoy es domingo', () => {
  const domingo = new Date(2027, 0, 3, 22, 0);
  assert.deepEqual(inicioDeSemana(domingo), new Date(2026, 11, 28));
  assert.equal(diasDeLaSemana(domingo).length, 7);
});

test('un lunes solo hay un día', () => {
  assert.equal(diasDeLaSemana(new Date(2026, 11, 28, 9, 0)).length, 1);
});

test('no cuenta manuales ni duplica dos fuentes', () => {
  const dias = diasDeLaSemana(new Date(2026, 11, 28, 23, 0));
  const registro = (count, dataOrigin, recordingMethod = 2) => ({
    startTime: new Date(2026, 11, 28, 10, 0).toISOString(),
    count,
    metadata: { dataOrigin, recordingMethod },
  });
  const [lunes] = sumarPorDia(
    [registro(1000, 'telefono'), registro(500, 'telefono'), registro(1200, 'reloj'), registro(9000, 'telefono', 3)],
    dias
  );
  assert.equal(lunes.pasos, 1500);
  assert.equal(lunes.manuales, 9000);
});

test('el lunes por la mañana también se sincroniza la semana anterior', () => {
  assert.equal(diasASincronizar(new Date(2027, 0, 4, 9, 0)).length, 8);
  assert.equal(diasASincronizar(new Date(2027, 0, 4, 12, 0)).length, 1);
  assert.equal(diasASincronizar(new Date(2027, 0, 5, 9, 0)).length, 2);
});

test('solo se guardan los días que subieron, con la fecha del teléfono', () => {
  const dia = (d, pasos) => ({ inicio: new Date(2027, 0, d), pasos });
  const filas = porGuardar(
    [dia(4, 500), dia(5, 900), dia(6, 0)],
    [{ fecha: '2027-01-04', pasos: 800 }, { fecha: '2027-01-05', pasos: 100 }],
    'u1'
  );
  assert.deepEqual(filas, [{ usuario_id: 'u1', fecha: '2027-01-05', pasos: 900 }]);
});

test('avisa solo de quien te acaba de pasar', () => {
  const tabla = [{ usuario_id: 'a', pasos: 900 }, { usuario_id: 'yo', pasos: 500 }, { usuario_id: 'b', pasos: 500 }];
  assert.deepEqual(vanDelante(tabla, 'yo'), ['a']);
  assert.deepEqual(teAcabanDePasar(null, ['a']), []);
  assert.deepEqual(teAcabanDePasar([], ['a']), ['a']);
  assert.deepEqual(teAcabanDePasar(['a'], ['a']), []);
});

test('fechas de un reto y de sus avisos', () => {
  assert.equal(diasQueQuedan('2026-12-28', 7, new Date(2026, 11, 28, 15)), 6);
  assert.equal(diasQueQuedan('2026-12-28', 14, new Date(2027, 0, 3)), 7);
  assert.equal(diasQueQuedan('2026-12-28', 7, new Date(2027, 0, 4)), 0);
  assert.equal(sumarDias('2026-12-28', 28), '2027-01-25');
  assert.equal(rangoSemana('2026-12-28'), '28 dic al 3 ene');
  assert.equal(rangoSemana('2026-12-28', 14), '28 dic al 10 ene');
  assert.deepEqual(avisosDelReto('2026-12-28', 7, new Date(2026, 11, 30)).map((a) => a.fecha), [new Date(2027, 0, 3, 10), new Date(2027, 0, 4, 13)]);
  assert.deepEqual(avisosDelReto('2026-12-28', 7, new Date(2027, 0, 3, 11)).map((a) => a.tipo), ['resultado']);
});

test('la zancada se repite y el avatar tiene valores por defecto', () => {
  assert.deepEqual(angulos(0), angulos(1));
  assert.equal(angulos(0.5).muslo, 32);
  assert.equal(avatarDe({ piel: '#000' }, 'x').piel, '#000');
  assert.equal(avatarDe(null, 'x').peinado, 'corto');
});

test('tarjeta de grupo: círculos y etiqueta', () => {
  const miembro = (id, nombre) => ({ usuario_id: id, perfiles: { nombre } });
  assert.deepEqual(circulos([miembro('yo', 'Ana')], 'yo'), ['Tú']);
  assert.deepEqual(circulos([miembro('a', 'miguel'), miembro('yo', 'Ana'), miembro('b', 'Luis'), miembro('c', 'Eva')], 'yo'), ['Tú', 'M', '+2']);
  const tabla = [{ usuario_id: 'a', pasos: 9, puesto: 1 }, { usuario_id: 'yo', pasos: 5, puesto: 2 }];
  assert.equal(etiqueta(tabla, [], 'yo').texto, 'Vas 2.º');
  assert.equal(etiqueta(tabla, [{ perdedor_id: 'yo', cumplida_en: null }], 'yo').texto, 'Te toca pagar');
  assert.equal(etiqueta(tabla, [{ perdedor_id: 'yo', cumplida_en: 'x' }], 'yo').texto, 'Vas 2.º');
  assert.equal(etiqueta([], [], 'yo').texto, 'Entras al próximo reto');
});

test('récords, rachas y medallas', () => {
  const s = (ganador, perdedor, pasos, cumplida = null) => ({ inicio: '2026-12-28', dias: 7, ganador_id: ganador, perdedor_id: perdedor, cumplida_en: cumplida, resultados: [{ usuario_id: 'yo', pasos }, { usuario_id: 'b', pasos: 10 }] });
  const semanas = [s('yo', 'b', 500), s('yo', 'b', 900), s('b', 'yo', 5, 'x'), s('yo', 'b', 100)];
  assert.deepEqual(resumen(semanas, 'yo'), { ganados: 3, pagados: 1, racha: 2 });
  assert.equal(mejorReto(semanas).pasos, 900);
  assert.equal(mejorReto([]), null);
  const filas = ['2026-12-29', '2026-12-30'].map((fecha) => ({ usuario_id: 'yo', fecha, pasos: 12000 }));
  assert.equal(rachaDeDias(filas, 'yo', '2026-12-31'), 2);
  assert.equal(rachaDeDias(filas, 'yo', '2027-01-01'), 0);
  assert.deepEqual(medallas(semanas, filas, 'yo').filter((m) => m.lograda).map((m) => m.nombre), ['Primera victoria', '10,000 pasos en un día', 'Cumplió una invitación']);
});

test('burlas: cuál falta por ver y por cuánto vas de último', () => {
  const p = { de_id: 'a', para_id: 'yo', fecha: '2026-12-31', frase: 1 };
  assert.equal(pullaSinVer([p], 'yo', []), p);
  assert.equal(pullaSinVer([p], 'yo', [marcaDePulla(p)]), null);
  assert.equal(pullaSinVer([p], 'a', []), null);
  const tabla = [{ usuario_id: 'a', pasos: 900, puesto: 1 }, { usuario_id: 'b', pasos: 500, puesto: 2 }, { usuario_id: 'yo', pasos: 100, puesto: 3 }];
  assert.equal(ventajaDelSiguiente(tabla, 'yo'), 400);
  assert.equal(ventajaDelSiguiente(tabla, 'b'), null);
});

test('mensajes sin leer, hora y versiones', () => {
  const ultimos = [{ grupo_id: 'g', persona_id: null, id: 5, de_id: 'b' }, { grupo_id: null, persona_id: 'b', id: 7, de_id: 'yo' }, { grupo_id: null, persona_id: 'c', id: 9, de_id: 'c' }];
  assert.deepEqual(porLeer(ultimos, { c: 9 }, 'yo'), ['g']);
  const ahora = new Date(2026, 11, 30, 18, 0);
  assert.equal(horaDeMensaje(new Date(2026, 11, 30, 9, 5), ahora), '9:05');
  assert.equal(horaDeMensaje(new Date(2026, 11, 29, 9, 5), ahora), '29/12');
  assert.equal(esMasNueva('v1.10.0', '1.9.2'), true);
  assert.equal(esMasNueva('v1.1.0', '1.1.0'), false);
  assert.equal(esMasNueva('v1.0.9', '1.1.0'), false);
});
