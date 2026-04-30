import { Planta, Medicion, Falla, ClasificacionFalla, ResultadoDiagnostico } from './types';

// ============================================================
// UMBRALES DE CLASIFICACIÓN
// ============================================================
const UMBRALES = {
  operativo_max: 5,
  alerta_max: 15,
  critico_max: 30,
  sobrecarga_min: 15,
} as const;

// ============================================================
// HELPER: Extraer ubicación de una medición
// Prioridad:
//   1. Campos directos (inversor, caja, string_numero)
//   2. Campo equipo ("Inv-1>CB-1") + string_id ("Str-1")
//   3. Parsear string_id con patrones
// ============================================================
function ubicacionMedicion(m: Medicion): { inversor: string; caja: string; string_numero: number; display: string; key: string } {
  // Opción 1: campos directos
  if (m.inversor && m.caja && m.string_numero) {
    const display = `${m.inversor} / ${m.caja} / S${m.string_numero}`;
    return { inversor: m.inversor, caja: m.caja, string_numero: m.string_numero, display, key: `${m.inversor}|${m.caja}|${m.string_numero}` };
  }

  // Opción 2: campo equipo + string_id
  const equipo = m.equipo || '';
  const sid = m.string_id || '';

  // Parsear equipo: "Inv-1>CB-1", "INV-1>CB-10", "Inv-3>CB-12"
  const equipoMatch = equipo.match(/(Inv[-\s]?\d+)[>\/\-](CB[-\s]?\d+)/i);
  if (equipoMatch) {
    const inv = equipoMatch[1];
    const caja = equipoMatch[2];

    // Parsear string_id: "Str-1", "Str-12", "Str-24"
    const strMatch = sid.match(/Str[-\s]?(\d+)/i);
    const num = strMatch ? parseInt(strMatch[1]) : 0;
    const display = `${inv} / ${caja} / S${num}`;
    return { inversor: inv, caja, string_numero: num, display, key: `${inv}|${caja}|${num}` };
  }

  // Opción 3: string_id contiene todo "INV-1/CB-3/S12"
  let match = sid.match(/(?:INV|Inv|inv)[-\s]?(\d+)[\/\-_](?:CB|Cbox|Caja|cb)[-\s]?(\d+)[\/\-_](?:S|Str|string|str)?(\d+)/i);
  if (match) {
    const inv = `Inv-${match[1]}`;
    const caja = `CB-${match[2]}`;
    const num = parseInt(match[3]);
    return { inversor: inv, caja, string_numero: num, display: `${inv} / ${caja} / S${num}`, key: `${inv}|${caja}|${num}` };
  }

  // Opción 4: patrón corto "I1/C3/S12"
  match = sid.match(/I(\d+)[\/\-_]C(\d+)[\/\-_]S?(\d+)/i);
  if (match) {
    const inv = `Inv-${match[1]}`;
    const caja = `CB-${match[2]}`;
    const num = parseInt(match[3]);
    return { inversor: inv, caja, string_numero: num, display: `${inv} / ${caja} / S${num}`, key: `${inv}|${caja}|${num}` };
  }

  // Opción 5: "1-3-12"
  match = sid.match(/^(\d+)-(\d+)-(\d+)$/);
  if (match) {
    const inv = `Inv-${match[1]}`;
    const caja = `CB-${match[2]}`;
    const num = parseInt(match[3]);
    return { inversor: inv, caja, string_numero: num, display: `${inv} / ${caja} / S${num}`, key: `${inv}|${caja}|${num}` };
  }

  // Sin patrón: usar equipo como display parcial
  if (equipo) {
    const strMatch = sid.match(/Str[-\s]?(\d+)/i);
    const num = strMatch ? parseInt(strMatch[1]) : 0;
    const display = `${equipo} / S${num}`;
    return { inversor: equipo, caja: '', string_numero: num, display, key: `eq|${equipo}|${num}` };
  }

  return { inversor: '', caja: '', string_numero: 0, display: sid || 'Sin ID', key: `sid|${sid}` };
}

// ============================================================
// 1. REFERENCIAS Isc POR STRING
// ============================================================
export interface ReferenciaString {
  planta_id: string;
  inversor: string;
  caja: string;
  string_numero: number;
  isc_referencia: number;
  num_muestras: number;
  desviacion_estandar: number;
}

export function calcularReferencias(planta_id: string, mediciones: Medicion[]): Map<string, ReferenciaString> {
  const refs = new Map<string, ReferenciaString>();
  const grupos = new Map<string, { ubicacion: ReturnType<typeof ubicacionMedicion>; valores: number[] }>();

  for (const m of mediciones) {
    if (m.planta_id !== planta_id) continue;
    if (m.amperios === null || m.amperios === undefined || m.amperios <= 0) continue;

    const ub = ubicacionMedicion(m);
    if (!grupos.has(ub.key)) {
      grupos.set(ub.key, { ubicacion: ub, valores: [] });
    }
    grupos.get(ub.key)!.valores.push(m.amperios);
  }

  for (const [, data] of grupos) {
    const { ubicacion: ub, valores } = data;
    if (valores.length === 0) continue;

    const sorted = [...valores].sort((a, b) => a - b);
    const n = sorted.length;
    const p10Idx = Math.floor(n * 0.1);
    const p90Idx = Math.ceil(n * 0.9) - 1;
    const filtrados = sorted.slice(p10Idx, p90Idx + 1);

    if (filtrados.length === 0) continue;

    const promedio = filtrados.reduce((sum, v) => sum + v, 0) / filtrados.length;
    const varianza = filtrados.reduce((sum, v) => sum + Math.pow(v - promedio, 2), 0) / filtrados.length;
    const desvStd = Math.sqrt(varianza);

    refs.set(ub.key, {
      planta_id,
      inversor: ub.inversor,
      caja: ub.caja,
      string_numero: ub.string_numero,
      isc_referencia: Math.round(promedio * 1000) / 1000,
      num_muestras: filtrados.length,
      desviacion_estandar: Math.round(desvStd * 1000) / 1000,
    });
  }

  return refs;
}

// ============================================================
// 2. CLASIFICACIÓN DE DESVIACIÓN
// ============================================================
export function clasificarDesviacion(desviacionPct: number, amperajeMedido: number): ClasificacionFalla {
  if (amperajeMedido !== null && amperajeMedido !== undefined && amperajeMedido < 0.05) {
    return 'OC (0A)';
  }

  const absDesv = Math.abs(desviacionPct);

  if (absDesv <= UMBRALES.operativo_max) {
    return 'Operativo (+/-5%)';
  }

  if (desviacionPct > 0 && desviacionPct > UMBRALES.sobrecarga_min) {
    return 'Sobrecarga (>+15%)';
  }

  if (desviacionPct < 0) {
    if (absDesv > UMBRALES.critico_max) return 'Fallo grave (<-30%)';
    if (absDesv > UMBRALES.alerta_max) return 'Critico (-15% a -30%)';
    return 'Alerta (-5% a -15%)';
  }

  return 'Operativo (+/-5%)';
}

// ============================================================
// 3. DIAGNÓSTICO DE UNA MEDICIÓN INDIVIDUAL
// ============================================================
export function diagnosticarMedicion(
  medicion: Medicion,
  referencias: Map<string, ReferenciaString>
): ResultadoDiagnostico | null {
  if (medicion.amperios === null || medicion.amperios === undefined) return null;

  const ub = ubicacionMedicion(medicion);
  const ref = referencias.get(ub.key);

  let iscReferencia: number;
  let desviacionPct: number;

  if (ref) {
    iscReferencia = ref.isc_referencia;
    desviacionPct = ((medicion.amperios - iscReferencia) / iscReferencia) * 100;
  } else {
    iscReferencia = 0;
    desviacionPct = medicion.amperios < 0.05 ? -100 : 0;
  }

  const clasificacion = clasificarDesviacion(desviacionPct, medicion.amperios);

  return {
    string_id: ub.key,
    cbox_id: ub.caja,
    inversor_id: ub.inversor,
    isc_medido: medicion.amperios,
    isc_referencia: iscReferencia,
    desviacion_pct: Math.round(desviacionPct * 100) / 100,
    clasificacion,
    timestamp: medicion.fecha,
    display_name: ub.display,
  };
}

// ============================================================
// 4. ANÁLISIS COMPLETO DE CAMPAÑA
// ============================================================
export interface ResumenCampana {
  total_mediciones: number;
  total_diagnosticos: number;
  operativos: number;
  alertas: number;
  criticos: number;
  fallas_fusible: number;
  fallas_graves: number;
  sobrecargas: number;
  sin_referencia: number;
  porcentaje_salud: number;
  diagnosticos: ResultadoDiagnostico[];
  peores_strings: ResultadoDiagnostico[];
}

export function analizarCampana(
  planta_id: string,
  mediciones: Medicion[]
): ResumenCampana {
  const medicionesPlanta = mediciones.filter(m => m.planta_id === planta_id);
  const referencias = calcularReferencias(planta_id, mediciones);

  const diagnosticos: ResultadoDiagnostico[] = [];
  let sinReferencia = 0;

  for (const m of medicionesPlanta) {
    const diag = diagnosticarMedicion(m, referencias);
    if (diag) {
      diagnosticos.push(diag);
      if (diag.isc_referencia === 0) sinReferencia++;
    }
  }

  const conteo = {
    operativos: 0,
    alertas: 0,
    criticos: 0,
    fallas_fusible: 0,
    fallas_graves: 0,
    sobrecargas: 0,
  };

  for (const d of diagnosticos) {
    switch (d.clasificacion) {
      case 'Operativo (+/-5%)': conteo.operativos++; break;
      case 'Alerta (-5% a -15%)': conteo.alertas++; break;
      case 'Critico (-15% a -30%)': conteo.criticos++; break;
      case 'Fallo grave (<-30%)': conteo.fallas_graves++; break;
      case 'OC (0A)': conteo.fallas_fusible++; break;
      case 'Sobrecarga (>+15%)': conteo.sobrecargas++; break;
    }
  }

  const peores = [...diagnosticos]
    .filter(d => d.clasificacion !== 'Operativo (+/-5%)')
    .sort((a, b) => a.desviacion_pct - b.desviacion_pct)
    .slice(0, 10);

  const porcentajeSalud = diagnosticos.length > 0
    ? Math.round((conteo.operativos / diagnosticos.length) * 100)
    : 100;

  return {
    total_mediciones: medicionesPlanta.length,
    total_diagnosticos: diagnosticos.length,
    ...conteo,
    sin_referencia: sinReferencia,
    porcentaje_salud: porcentajeSalud,
    diagnosticos,
    peores_strings: peores,
  };
}

// ============================================================
// 5. ANÁLISIS DE FALLAS (Fusibles)
// ============================================================
export interface EstadisticasFallas {
  total_fallas: number;
  fallas_activas: number;
  fallas_resueltas: number;
  por_tipo: Record<string, number>;
  por_inversor: Record<string, number>;
  reincidencia: ReincidenciaFalla[];
  ultimas_fallas: Falla[];
}

// Evento individual de una falla (para el panel de reincidencia)
export interface FallaEvento {
  fecha: string;
  polaridad: string;
  amperios: number;
  nota: string;
}

export interface ReincidenciaFalla {
  inversor: string;
  caja: string;
  string_numero: number;
  total_fallas: number;
  eventos: FallaEvento[];
  polaridades_unicas: string[];
  ultima_fecha: string;
  severidad: 'baja' | 'media' | 'alta' | 'critica';
}

export function analizarFallas(
  planta_id: string,
  fallas: Falla[]
): EstadisticasFallas {
  const fallasPlanta = fallas.filter(f => f.planta_id === planta_id);
  const activas = fallasPlanta.filter(f => f.resuelta === false);
  const resueltas = fallasPlanta.filter(f => f.resuelta === true);

  // Por tipo
  const porTipo: Record<string, number> = {};
  for (const f of fallasPlanta) {
    const tipo = f.tipo || 'Sin tipo';
    porTipo[tipo] = (porTipo[tipo] || 0) + 1;
  }

  // Por inversor
  const porInversor: Record<string, number> = {};
  for (const f of fallasPlanta) {
    const inv = f.inversor || 'Sin asignar';
    porInversor[inv] = (porInversor[inv] || 0) + 1;
  }

  // Reincidencia: strings que han fallado más de una vez
  // Parsear string_numero desde "Str-12" → 12
  const mapaReincidencia = new Map<string, {
    inversor: string;
    caja: string;
    string_numero: number;
    eventos: FallaEvento[];
    polaridades: string[];
  }>();

  for (const f of fallasPlanta) {
    // Extraer número de string: "Str-12" → 12, "12" → 12
    const strNum = parseInt((f.string || '').replace(/\D/g, '')) || 0;
    const key = `${f.inversor}|${f.caja}|${strNum}`;
    const existing = mapaReincidencia.get(key);
    const evento: FallaEvento = {
      fecha: f.fecha,
      polaridad: f.polaridad || '',
      amperios: f.amperios,
      nota: f.nota || '',
    };

    if (existing) {
      existing.eventos.push(evento);
      if (f.polaridad) existing.polaridades.push(f.polaridad);
    } else {
      mapaReincidencia.set(key, {
        inversor: f.inversor,
        caja: f.caja,
        string_numero: strNum,
        eventos: [evento],
        polaridades: f.polaridad ? [f.polaridad] : [],
      });
    }
  }

  const reincidencia: ReincidenciaFalla[] = [];
  for (const [, datos] of mapaReincidencia) {
    if (datos.eventos.length > 1) {
      const eventosOrdenados = [...datos.eventos].sort((a, b) => a.fecha.localeCompare(b.fecha));
      const fechasOrdenadas = eventosOrdenados.map(e => e.fecha);
      let severidad: ReincidenciaFalla['severidad'] = 'baja';
      if (datos.eventos.length >= 5) severidad = 'critica';
      else if (datos.eventos.length >= 4) severidad = 'alta';
      else if (datos.eventos.length >= 3) severidad = 'media';

      reincidencia.push({
        inversor: datos.inversor,
        caja: datos.caja,
        string_numero: datos.string_numero,
        total_fallas: datos.eventos.length,
        eventos: eventosOrdenados,
        polaridades_unicas: [...new Set(datos.polaridades)],
        ultima_fecha: fechasOrdenadas[fechasOrdenadas.length - 1],
        severidad,
      });
    }
  }

  // Ordenar reincidencia por severidad y cantidad
  const severidadOrder: Record<string, number> = { critica: 0, alta: 1, media: 2, baja: 3 };
  reincidencia.sort((a, b) => {
    const sa = severidadOrder[a.severidad];
    const sb = severidadOrder[b.severidad];
    if (sa !== sb) return sa - sb;
    return b.total_fallas - a.total_fallas;
  });

  // Últimas 20 fallas
  const ultimas = [...fallasPlanta]
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, 20);

  return {
    total_fallas: fallasPlanta.length,
    fallas_activas: activas.length,
    fallas_resueltas: resueltas.length,
    por_tipo: porTipo,
    por_inversor: porInversor,
    reincidencia,
    ultimas_fallas: ultimas,
  };
}

// ============================================================
// 6. SALUD GENERAL DE LA PLANTA
// ============================================================
export function calcularSaludPlanta(
  planta_id: string,
  mediciones: Medicion[],
  fallas: Falla[]
): number {
  const fallasPlanta = fallas.filter(f => f.planta_id === planta_id && f.resuelta === false);
  const medicionesPlanta = mediciones.filter(m => m.planta_id === planta_id);

  if (medicionesPlanta.length === 0 && fallasPlanta.length === 0) {
    return 100;
  }

  const ultimas = new Map<string, Medicion>();
  for (const m of medicionesPlanta) {
    if (m.amperios === null || m.amperios === undefined) continue;
    const ub = ubicacionMedicion(m);
    const existing = ultimas.get(ub.key);
    if (!existing || m.fecha > existing.fecha) {
      ultimas.set(ub.key, m);
    }
  }

  if (ultimas.size === 0) {
    if (fallasPlanta.length > 0) return Math.max(0, 100 - fallasPlanta.length * 5);
    return 100;
  }

  const referencias = calcularReferencias(planta_id, mediciones);
  let stringsSaludables = 0;
  let totalDiagnosticos = 0;

  for (const [, m] of ultimas) {
    const diag = diagnosticarMedicion(m, referencias);
    if (diag) {
      totalDiagnosticos++;
      if (diag.clasificacion === 'Operativo (+/-5%)') {
        stringsSaludables++;
      }
    }
  }

  if (totalDiagnosticos === 0) return 100;

  const penalizacionFallas = Math.min(fallasPlanta.length * 2, 20);
  const saludBase = (stringsSaludables / totalDiagnosticos) * 100;
  return Math.max(0, Math.min(100, Math.round(saludBase - penalizacionFallas)));
}

// ============================================================
// 7. DATOS DEL ÚLTIMO DIAGNÓSTICO PARA EL RESUMEN
// ============================================================
export interface ResumenStrings {
  total_strings: number;
  operativos: number;
  con_problema: number;
  sin_datos: number;
  diagnostico_por_string: Map<string, ResultadoDiagnostico>;
}

export function obtenerResumenStrings(
  planta: Planta,
  mediciones: Medicion[]
): ResumenStrings {
  const medicionesPlanta = mediciones.filter(m => m.planta_id === planta.id);
  const referencias = calcularReferencias(planta.id, mediciones);

  const todosStrings = new Map<string, { inversor: string; caja: string; num: number }>();
  for (const inv of planta.config_electrica) {
    const invNombre = `Inv-${inv.numero}`;
    for (const caja of inv.cajas) {
      for (let s = 1; s <= caja.num_strings; s++) {
        const key = `${invNombre}|${caja.nombre}|${s}`;
        todosStrings.set(key, { inversor: invNombre, caja: caja.nombre, num: s });
      }
    }
  }

  const ultimasMediciones = new Map<string, Medicion>();
  for (const m of medicionesPlanta) {
    const ub = ubicacionMedicion(m);
    const existing = ultimasMediciones.get(ub.key);
    if (!existing || m.fecha > existing.fecha) {
      ultimasMediciones.set(ub.key, m);
    }
  }

  let operativos = 0;
  let conProblema = 0;
  let sinDatos = 0;
  const diagnosticoMap = new Map<string, ResultadoDiagnostico>();

  for (const [key] of todosStrings) {
    const med = ultimasMediciones.get(key);
    if (!med || med.amperios === null) {
      sinDatos++;
      continue;
    }

    const diag = diagnosticarMedicion(med, referencias);
    if (diag) {
      diagnosticoMap.set(key, diag);
      if (diag.clasificacion === 'Operativo (+/-5%)') {
        operativos++;
      } else {
        conProblema++;
      }
    } else {
      sinDatos++;
    }
  }

  return {
    total_strings: todosStrings.size,
    operativos,
    con_problema: conProblema,
    sin_datos: sinDatos,
    diagnostico_por_string: diagnosticoMap,
  };
}

// ============================================================
// 8. HELPERS
// ============================================================

export function formatoPorcentaje(valor: number): string {
  return `${valor >= 0 ? '+' : ''}${valor.toFixed(1)}%`;
}

export function colorClasificacion(clasificacion: ClasificacionFalla): string {
  switch (clasificacion) {
    case 'Operativo (+/-5%)': return 'text-green-400';
    case 'Alerta (-5% a -15%)': return 'text-yellow-400';
    case 'Critico (-15% a -30%)': return 'text-orange-400';
    case 'Fallo grave (<-30%)': return 'text-red-500';
    case 'OC (0A)': return 'text-red-400';
    case 'Sobrecarga (>+15%)': return 'text-blue-400';
    default: return 'text-gray-400';
  }
}

export function bgClasificacion(clasificacion: ClasificacionFalla): string {
  switch (clasificacion) {
    case 'Operativo (+/-5%)': return 'bg-green-500/20 text-green-400 border-green-500/30';
    case 'Alerta (-5% a -15%)': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
    case 'Critico (-15% a -30%)': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
    case 'Fallo grave (<-30%)': return 'bg-red-600/20 text-red-500 border-red-600/30';
    case 'OC (0A)': return 'bg-red-500/20 text-red-400 border-red-500/30';
    case 'Sobrecarga (>+15%)': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
  }
}

export function labelClasificacion(clasificacion: ClasificacionFalla): string {
  return clasificacion;
}

export function colorSeveridad(severidad: string): string {
  switch (severidad) {
    case 'critica': return 'text-red-400 bg-red-500/20 border-red-500/30';
    case 'alta': return 'text-orange-400 bg-orange-500/20 border-orange-500/30';
    case 'media': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
    case 'baja': return 'text-blue-400 bg-blue-500/20 border-blue-500/30';
    default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
  }
}