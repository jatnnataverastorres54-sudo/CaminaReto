import test from 'node:test';
import assert from 'node:assert/strict';
import { diasDeLaSemana, inicioDeSemana, sumarPorDia } from '../src/calculos.js';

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
