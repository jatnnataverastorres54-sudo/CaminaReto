// Funciones sin nada del teléfono, para poder probarlas solas.
import { idioma, t } from './idioma.js';

export const METODO_MANUAL = 3; // valor de Health Connect para "agregado a mano"

// Lunes a las 00:00 de la semana de `fecha`.
export function inicioDeSemana(fecha) {
  const desdeLunes = (fecha.getDay() + 6) % 7; // lunes = 0, domingo = 6
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() - desdeLunes);
}

// Un tramo por día, desde el lunes hasta `ahora`.
export function diasDeLaSemana(ahora) {
  const lunes = inicioDeSemana(ahora);
  const dias = [];
  for (let i = 0; i < 7; i++) {
    const inicio = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i);
    if (inicio > ahora) break;
    const manana = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i + 1);
    dias.push({ inicio, fin: manana < ahora ? manana : ahora });
  }
  return dias;
}

// Suma los registros de Health Connect por día, sin los manuales.
// Si varias apps cuentan los mismos pasos (por ejemplo, el teléfono y el reloj),
// se toma la que tenga más ese día en vez de sumarlas, para no contarlos dos veces.
export function sumarPorDia(registros, dias) {
  return dias.map(({ inicio, fin }) => {
    const porApp = {};
    let manuales = 0;
    for (const registro of registros) {
      const momento = new Date(registro.startTime);
      if (momento < inicio || momento >= fin) continue;
      if (registro.metadata?.recordingMethod === METODO_MANUAL) {
        manuales += registro.count;
        continue;
      }
      const app = registro.metadata?.dataOrigin ?? 'desconocido';
      porApp[app] = (porApp[app] ?? 0) + registro.count;
    }
    return { inicio, pasos: Math.max(0, ...Object.values(porApp)), manuales };
  });
}

// Fecha del teléfono como la guarda la base de datos: AAAA-MM-DD.
export function fechaTexto(fecha) {
  const dos = (n) => String(n).padStart(2, '0');
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

// La semana actual y, el lunes antes de las 12:00, también la anterior (aún se puede sincronizar).
export function diasASincronizar(ahora) {
  const actual = diasDeLaSemana(ahora);
  if (ahora.getDay() !== 1 || ahora.getHours() >= 12) return actual;
  const domingoPasado = new Date(inicioDeSemana(ahora).getTime() - 1);
  return [...diasDeLaSemana(domingoPasado), ...actual];
}

// Solo se guarda un día si tiene más pasos que lo ya guardado. Así un dato a medias
// (el iPhone borra lo de hace más de 7 días) no pisa uno completo, y no se guardan ceros.
export function porGuardar(dias, guardados, usuarioId) {
  const anterior = new Map(guardados.map((g) => [g.fecha, g.pasos]));
  return dias
    .map((d) => ({ usuario_id: usuarioId, fecha: fechaTexto(d.inicio), pasos: Math.min(d.pasos, 100000) }))
    .filter((fila) => fila.pasos > (anterior.get(fila.fecha) ?? 0));
}

// Suma días a una fecha AAAA-MM-DD y devuelve otra igual.
export function sumarDias(texto, dias) {
  const [a, m, d] = texto.split('-').map(Number);
  return fechaTexto(new Date(a, m - 1, d + dias));
}

// Cuántos días faltan para que termine un reto (su último día cuenta como 0).
export function diasQueQuedan(inicio, dias, ahora) {
  const [a, m, d] = inicio.split('-').map(Number);
  const ultimo = new Date(a, m - 1, d + dias - 1);
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  return Math.max(0, Math.round((ultimo - hoy) / 86400000));
}

// "28 dic al 3 ene" a partir del lunes en formato AAAA-MM-DD.
export function rangoSemana(inicio, dias = 7) {
  const en = idioma() === 'en';
  const meses = en
    ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    : ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const texto = (f) => {
    const [, m, d] = f.split('-').map(Number);
    return en ? `${meses[m - 1]} ${d}` : `${d} ${meses[m - 1]}`;
  };
  return t('{desde} al {hasta}', { desde: texto(inicio), hasta: texto(sumarDias(inicio, dias - 1)) });
}

// Cuándo avisar de un reto: su último día a las 10:00 y, al día siguiente, el resultado a las 13:00.
// Solo se devuelven los momentos que aún no han pasado.
export function avisosDelReto(inicio, dias, ahora) {
  const [a, m, d] = inicio.split('-').map(Number);
  return [
    { tipo: 'ultimo', fecha: new Date(a, m - 1, d + dias - 1, 10) },
    { tipo: 'resultado', fecha: new Date(a, m - 1, d + dias, 13) },
  ].filter((aviso) => aviso.fecha > ahora);
}

// Quiénes van delante de ti. Sirve para saber quién te acaba de pasar.
export function vanDelante(posiciones, usuarioId) {
  const yo = posiciones.find((p) => p.usuario_id === usuarioId);
  if (!yo) return [];
  return posiciones.filter((p) => p.pasos > yo.pasos).map((p) => p.usuario_id);
}

// La primera vez (`antes` es null) no se avisa de nadie.
export function teAcabanDePasar(antes, ahora) {
  return antes ? ahora.filter((id) => !antes.includes(id)) : [];
}

// Los círculos de la tarjeta de un grupo: tú, otra persona y cuántos más.
export function circulos(miembros, usuarioId) {
  const otros = miembros.filter((m) => m.usuario_id !== usuarioId);
  const lista = [t('Tú')];
  if (otros.length) lista.push((otros[0].perfiles?.nombre ?? '?').trim().charAt(0).toUpperCase() || '?');
  if (otros.length > 1) lista.push(`+${otros.length - 1}`);
  return lista;
}

// La etiqueta de la tarjeta: lo que debes pesa más que cómo vas.
export function etiqueta(posiciones, semanasCerradas, usuarioId) {
  if (semanasCerradas.some((s) => s.perdedor_id === usuarioId && !s.cumplida_en)) {
    return { texto: t('Te toca pagar'), tono: 'coral' };
  }
  const yo = posiciones.find((p) => p.usuario_id === usuarioId);
  if (!yo) return { texto: t('Entras al próximo reto'), tono: 'verde' };
  if (posiciones.length < 2) return { texto: t('Falta un rival'), tono: 'verde' };
  if (!yo.pasos) return { texto: t('Sin pasos aún'), tono: 'verde' };
  return { texto: t('Vas {puesto}.º', { puesto: yo.puesto }), tono: yo.puesto === 1 ? 'dorado' : 'verde' };
}

// Ganados, pagados y racha de victorias. `semanas` viene de la más nueva a la más vieja.
export function resumen(semanas, usuarioId) {
  let racha = 0;
  for (const s of semanas.filter((s) => s.resultados.some((r) => r.usuario_id === usuarioId))) {
    if (s.ganador_id !== usuarioId) break;
    racha++;
  }
  return {
    ganados: semanas.filter((s) => s.ganador_id === usuarioId).length,
    pagados: semanas.filter((s) => s.perdedor_id === usuarioId).length,
    racha,
  };
}

export const META_DIARIA = 5000;

// Días seguidos llegando a la meta. Hoy no rompe la racha si todavía no has llegado.
export function rachaDeDias(filas, usuarioId, hoy, meta = META_DIARIA) {
  const logrados = new Set(filas.filter((f) => f.usuario_id === usuarioId && f.pasos >= meta).map((f) => f.fecha));
  let dia = logrados.has(hoy) ? hoy : sumarDias(hoy, -1);
  let cuenta = 0;
  while (logrados.has(dia)) {
    cuenta++;
    dia = sumarDias(dia, -1);
  }
  return cuenta;
}

// El mayor total que alguien ha hecho en un reto del grupo.
export function mejorReto(semanas) {
  let mejor = null;
  for (const s of semanas) {
    for (const r of s.resultados) {
      if (r.pasos > (mejor?.pasos ?? 0)) mejor = { usuario_id: r.usuario_id, pasos: r.pasos, inicio: s.inicio, dias: s.dias };
    }
  }
  return mejor;
}

export function medallas(semanas, filas, usuarioId) {
  const { ganados } = resumen(semanas, usuarioId);
  // La mayor racha de victorias de la historia, no solo la actual.
  let seguidas = 0;
  let maximas = 0;
  for (const s of semanas) {
    seguidas = s.ganador_id === usuarioId ? seguidas + 1 : 0;
    maximas = Math.max(maximas, seguidas);
  }
  return [
    ['🥇', 'Primera victoria', ganados >= 1],
    ['🔥', 'Tres retos seguidos', maximas >= 3],
    ['👑', 'Cinco victorias', ganados >= 5],
    ['🚶', '10,000 pasos en un día', filas.some((f) => f.usuario_id === usuarioId && f.pasos >= 10000)],
    ['🚀', '20,000 pasos en un día', filas.some((f) => f.usuario_id === usuarioId && f.pasos >= 20000)],
    ['🤝', 'Cumplió una invitación', semanas.some((s) => s.perdedor_id === usuarioId && s.cumplida_en)],
  ].map(([icono, nombre, lograda]) => ({ icono, nombre, lograda }));
}

// Cada burla se reconoce por quién la mandó, el día y la frase.
export const marcaDePulla = (p) => `${p.de_id}:${p.fecha}:${p.frase}${p.texto ? `:${p.texto}` : ''}`;

// La primera burla para ti que todavía no has visto en grande.
export function pullaSinVer(pullas, usuarioId, vistas) {
  return pullas.find((p) => p.para_id === usuarioId && !vistas.includes(marcaDePulla(p))) ?? null;
}

// Si vas de último, cuántos pasos te faltan para alcanzar al siguiente; si no, null.
export function ventajaDelSiguiente(posiciones, usuarioId) {
  const yo = posiciones.find((p) => p.usuario_id === usuarioId);
  if (!yo || posiciones.some((p) => p.puesto > yo.puesto)) return null;
  const delante = posiciones.filter((p) => p.puesto < yo.puesto).map((p) => p.pasos);
  return delante.length ? Math.min(...delante) - yo.pasos : null;
}

// Conversaciones con algo de otra persona que todavía no has abierto.
export function porLeer(ultimos, vistos, usuarioId) {
  return ultimos
    .filter((m) => m.de_id !== usuarioId && m.id > (vistos[m.grupo_id ?? m.persona_id] ?? 0))
    .map((m) => m.grupo_id ?? m.persona_id);
}

// La hora si es de hoy; si no, el día y el mes.
export function horaDeMensaje(cuando, ahora) {
  const d = new Date(cuando);
  const dos = (n) => String(n).padStart(2, '0');
  return d.toDateString() === ahora.toDateString() ? `${d.getHours()}:${dos(d.getMinutes())}` : `${d.getDate()}/${d.getMonth() + 1}`;
}

// Compara versiones como "v1.10.0" y "1.9.2".
export function esMasNueva(publicada, actual) {
  const partes = (v) => String(v).replace(/^v/, '').split('.').map(Number);
  const [a, b] = [partes(publicada), partes(actual)];
  for (let i = 0; i < 3; i++) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }
  return false;
}
