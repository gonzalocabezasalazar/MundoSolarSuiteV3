// src/lib/excel-generator.ts
// Generador de Excel profesional para informes de plantas fotovoltaicas

import * as XLSX from 'xlsx';
import type {
  DatosInforme,
  ResumenCBInforme,
  StringProblemaInforme,
  RecurrenciaInforme,
  TopCBInforme,
} from './report-generator';

/* ══════════════════════════════════════════════════════════════════
   HELPERS
   ══════════════════════════════════════════════════════════════════ */

function cs(obj: any, key: string): string {
  const v = obj?.[key];
  return typeof v === 'string' ? v : '';
}

/* ══════════════════════════════════════════════════════════════════
   ESTILOS EXCEL
   ══════════════════════════════════════════════════════════════════ */

const STYLES = {
  titulo: {
    font: { bold: true, sz: 18, color: { rgb: '1A3A5C' } },
    alignment: { horizontal: 'center' as const },
  },
  subtitulo: {
    font: { bold: true, sz: 12, color: { rgb: '1A3A5C' } },
    alignment: { horizontal: 'center' as const },
  },
  encabezado: {
    font: { bold: true, sz: 10, color: { rgb: 'FFFFFF' } },
    fill: { fgColor: { rgb: '1A3A5C' } },
    alignment: { horizontal: 'center' as const, vertical: 'center' as const },
    border: {
      top: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
      bottom: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
      left: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
      right: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
    },
  },
  encabezadoRojo: {
    font: { bold: true, sz: 10, color: { rgb: 'FFFFFF' } },
    fill: { fgColor: { rgb: 'C0392B' } },
    alignment: { horizontal: 'center' as const, vertical: 'center' as const },
    border: {
      top: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
      bottom: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
      left: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
      right: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
    },
  },
  encabezadoVerde: {
    font: { bold: true, sz: 10, color: { rgb: 'FFFFFF' } },
    fill: { fgColor: { rgb: '1E8449' } },
    alignment: { horizontal: 'center' as const, vertical: 'center' as const },
    border: {
      top: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
      bottom: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
      left: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
      right: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
    },
  },
  encabezadoDorado: {
    font: { bold: true, sz: 10, color: { rgb: '333333' } },
    fill: { fgColor: { rgb: 'F4C430' } },
    alignment: { horizontal: 'center' as const, vertical: 'center' as const },
    border: {
      top: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
      bottom: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
      left: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
      right: { style: 'thin' as const, color: { rgb: 'CCCCCC' } },
    },
  },
  celda: {
    font: { sz: 9 },
    border: {
      top: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      bottom: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      left: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      right: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
    },
  },
  celdaRoja: {
    font: { sz: 9, color: { rgb: '8B0000' } },
    fill: { fgColor: { rgb: 'FFD2D2' } },
    border: {
      top: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      bottom: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      left: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      right: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
    },
  },
  celdaAmarilla: {
    font: { sz: 9 },
    fill: { fgColor: { rgb: 'FFF8D2' } },
    border: {
      top: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      bottom: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      left: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      right: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
    },
  },
  celdaVerde: {
    font: { sz: 9, color: { rgb: '1E8449' } },
    fill: { fgColor: { rgb: 'D5F5E3' } },
    border: {
      top: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      bottom: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      left: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      right: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
    },
  },
  celdaGris: {
    font: { sz: 9, color: { rgb: '666666' } },
    fill: { fgColor: { rgb: 'F0F4F8' } },
    border: {
      top: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      bottom: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      left: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
      right: { style: 'thin' as const, color: { rgb: 'E0E0E0' } },
    },
  },
  kpiLabel: {
    font: { bold: true, sz: 10, color: { rgb: '1A3A5C' } },
    alignment: { horizontal: 'right' as const },
    border: {
      bottom: { style: 'medium' as const, color: { rgb: '1A3A5C' } },
    },
  },
  kpiValor: {
    font: { bold: true, sz: 14, color: { rgb: '1A3A5C' } },
    alignment: { horizontal: 'center' as const },
    border: {
      bottom: { style: 'medium' as const, color: { rgb: '1A3A5C' } },
    },
  },
  seccionTitulo: {
    font: { bold: true, sz: 11, color: { rgb: 'FFFFFF' } },
    fill: { fgColor: { rgb: '2E6DA4' } },
    alignment: { horizontal: 'left' as const },
  },
};
// Agregar después de const STYLES = { ... };

function setEstiloCelda(ws: XLSX.WorkSheet, ref: string, estilo: any) {
  if (!ws[ref]) ws[ref] = {} as any;
  (ws[ref] as any).s = estilo;
}

function addMerge(ws: XLSX.WorkSheet, r1: number, c1: number, r2: number, c2: number) {
  if (!ws['!merges']) ws['!merges'] = [];
  ws['!merges'].push({ s: { r: r1, c: c1 }, e: { r: r2, c: c2 } });
}

/* ══════════════════════════════════════════════════════════════════
   HOJA 1: RESUMEN
   ══════════════════════════════════════════════════════════════════ */

function crearHojaResumen(datos: DatosInforme): XLSX.WorkSheet {
  const ws = XLSX.utils.aoa_to_sheet([[]]);
  const { planta, estadisticas, filtros, periodoStr, fechaGeneracion, analisisIA } = datos;
  const nombre = cs(planta, 'nombre') || 'Planta';
  const capacidad = cs(planta, 'capacidad') || cs(planta, 'potencia') || '';
  const configElec = planta?.config_electrica;
  const nInv = Array.isArray(configElec) ? configElec.length : 0;

  let fila = 1;

  // Título
  const tipoStr = filtros.tipo === 'fusibles' ? 'FUSIBLES OPERADOS' : 'MEDICIONES DE STRINGS';
  XLSX.utils.sheet_add_aoa(ws, [[`INFORME TECNICO DE ${tipoStr}`]], { origin: `A${fila}` });
  setEstiloCelda(ws, `A${fila}`, STYLES.titulo);
  addMerge(ws, fila - 1, 0, fila - 1, 5);
  fila += 2;

  // Subtítulo
  XLSX.utils.sheet_add_aoa(ws, [[`${nombre}${capacidad ? ` — ${capacidad}` : ''}  |  Periodo: ${periodoStr}  |  ${fechaGeneracion}`]], { origin: `A${fila}` });
  setEstiloCelda(ws, `A${fila}`, STYLES.subtitulo);
  addMerge(ws, fila - 1, 0, fila - 1, 5);
  fila += 2;

  // Datos del proyecto
  const datosProyecto = [
    ['DATOS DEL PROYECTO', '', 'CONFIGURACION', ''],
    ['Planta', nombre, 'Inversores', String(nInv)],
    ['Capacidad', capacidad || '-', 'Paneles/string', cs(planta, 'panels_por_string') || cs(planta, 'panelesPorString') || '-'],
    ['Ubicacion', cs(planta, 'ubicacion') || '-', 'Modulo FV', cs(planta, 'modulo') || cs(planta, 'moduloFV') || '-'],
    ['Empresa', cs(planta, 'empresa') || 'S-energy Spa', 'Tecnico', filtros.tecnico || 'Todos'],
  ];

  datosProyecto.forEach((row, idx) => {
    XLSX.utils.sheet_add_aoa(ws, [row], { origin: `A${fila}` });
    if (idx === 0) {
      row.forEach((_, ci) => { setEstiloCelda(ws, XLSX.utils.encode_cell({ r: fila - 1, c: ci }), STYLES.encabezado); });
      addMerge(ws, fila - 1, 0, fila - 1, 1);
      addMerge(ws, fila - 1, 2, fila - 1, 3);
    } else {
      row.forEach((_, ci) => {
        const ref = XLSX.utils.encode_cell({ r: fila - 1, c: ci });
        setEstiloCelda(ws, ref, ci % 2 === 0 ? STYLES.kpiLabel : STYLES.celda);
      });
    }
    fila++;
  });

  fila += 1;

  // KPIs
  XLSX.utils.sheet_add_aoa(ws, [['INDICADORES CLAVE DE DESEMPENO']], { origin: `A${fila}` });
  setEstiloCelda(ws, `A${fila}`, STYLES.seccionTitulo);
  addMerge(ws, fila - 1, 0, fila - 1, 5);
  fila += 1;

  const kpis = [
    ['Total Strings', estadisticas.totalMeds, 'NORMAL', estadisticas.normales],
    ['ALERTA', estadisticas.alertas, 'CRITICO', estadisticas.criticos],
    ['Salud %', `${estadisticas.salud.toFixed(1)}%`, 'I Media', `${estadisticas.iMedia.toFixed(2)} A`],
    ['Total Fallas', estadisticas.totalFallas, 'Strings Afect.', estadisticas.stringsAfectados],
    ['Fallas Activas', estadisticas.fallasActivas, 'Con Recurrencia', estadisticas.conRecurrencia],
  ];

  kpis.forEach((row) => {
    XLSX.utils.sheet_add_aoa(ws, [row], { origin: `A${fila}` });
    [0, 2].forEach((ci) => {
      setEstiloCelda(ws, XLSX.utils.encode_cell({ r: fila - 1, c: ci }), STYLES.kpiLabel);
    });
    [1, 3].forEach((ci) => {
      setEstiloCelda(ws, XLSX.utils.encode_cell({ r: fila - 1, c: ci }), STYLES.kpiValor);
    });
    fila++;
  });

  fila += 1;

  // Análisis IA
  if (analisisIA) {
    XLSX.utils.sheet_add_aoa(ws, [['ANALISIS TECNICO']], { origin: `A${fila}` });
    setEstiloCelda(ws, `A${fila}`, STYLES.seccionTitulo);
    addMerge(ws, fila - 1, 0, fila - 1, 5);
    fila += 1;

    const secciones = [
      ['Resumen Ejecutivo', analisisIA.resumen_ejecutivo],
      ['Diagnostico Strings', analisisIA.diagnostico_strings],
      ['Diagnostico Fusibles', analisisIA.diagnostico_fusibles],
      ['Tendencias', analisisIA.tendencias],
    ];

    secciones.forEach(([titulo, texto]) => {
      if (!texto) return;
      XLSX.utils.sheet_add_aoa(ws, [[titulo]], { origin: `A${fila}` });
      setEstiloCelda(ws, `A${fila}`, { font: { bold: true, sz: 10, color: { rgb: '2E6DA4' } } });
      fila += 1;

      const lineas: string[] = [];
      const words = texto.split(' ');
      let lineaActual = '';
      words.forEach((w) => {
        if ((lineaActual + ' ' + w).length > 100) {
          lineas.push(lineaActual);
          lineaActual = w;
        } else {
          lineaActual = lineaActual ? lineaActual + ' ' + w : w;
        }
      });
      if (lineaActual) lineas.push(lineaActual);

      lineas.forEach((l) => {
        XLSX.utils.sheet_add_aoa(ws, [[l]], { origin: `A${fila}` });
        setEstiloCelda(ws, `A${fila}`, STYLES.celda);
        addMerge(ws, fila - 1, 0, fila - 1, 5);
        fila++;
      });
      fila += 1;
    });

    // Recomendaciones
    if (analisisIA.recomendaciones) {
      XLSX.utils.sheet_add_aoa(ws, [['RECOMENDACIONES']], { origin: `A${fila}` });
      setEstiloCelda(ws, `A${fila}`, { font: { bold: true, sz: 10, color: { rgb: '1E8449' } } });
      fila += 1;

      analisisIA.recomendaciones.split('\n').filter(Boolean).forEach((rec) => {
        const limpio = rec.replace(/^[-*]\s*/, '').trim();
        if (!limpio) return;
        XLSX.utils.sheet_add_aoa(ws, [[limpio]], { origin: `A${fila}` });
        setEstiloCelda(ws, `A${fila}`, STYLES.celda);
        addMerge(ws, fila - 1, 0, fila - 1, 5);
        fila++;
      });
    }
  }

  ws['!cols'] = [
    { wch: 18 }, { wch: 16 }, { wch: 18 }, { wch: 16 }, { wch: 18 }, { wch: 16 },
  ];

  return ws;
}

/* ══════════════════════════════════════════════════════════════════
   HOJA 2: RESUMEN POR CAJA DE CONEXION
   ══════════════════════════════════════════════════════════════════ */

function crearHojaResumenCB(datos: DatosInforme): XLSX.WorkSheet {
  const { resumenCB, estadisticas } = datos;

  const encabezados = ['Equipo', 'N Strings', 'I Media (A)', 'I Min (A)', 'I Max (A)', 'Desv Global %', 'Alertas', 'Criticos'];
  const rows = resumenCB.map((cb) => [
    cb.equipo,
    cb.nStrings,
    cb.iMedia,
    cb.iMin,
    cb.iMax,
    cb.desvGlobalPct,
    cb.nAlertas,
    cb.nCriticos,
  ]);

  const ws = XLSX.utils.aoa_to_sheet([encabezados, ...rows]);

  // Aplicar estilos
  encabezados.forEach((_, ci) => {
    const cell = ws[XLSX.utils.encode_cell({ r: 0, c: ci })];
    if (cell) cell.s = STYLES.encabezado;
  });

  rows.forEach((row, ri) => {
    row.forEach((_, ci) => {
      const cell = ws[XLSX.utils.encode_cell({ r: ri + 1, c: ci })];
      if (!cell) return;
      const cb = resumenCB[ri];
      if (cb.nCriticos > 0) cell.s = STYLES.celdaRoja;
      else if (cb.nAlertas > 0) cell.s = STYLES.celdaAmarilla;
      else if (ri % 2 === 0) cell.s = STYLES.celdaGris;
      else cell.s = STYLES.celda;
    });
  });

  ws['!cols'] = [
    { wch: 24 }, { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 10 }, { wch: 10 },
  ];

  return ws;
}

/* ══════════════════════════════════════════════════════════════════
   HOJA 3: STRINGS FUERA DE RANGO
   ══════════════════════════════════════════════════════════════════ */

function crearHojaStringsProblema(datos: DatosInforme): XLSX.WorkSheet {
  const { stringsProblema } = datos;

  const encabezados = ['#', 'Equipo', 'String', 'I (A)', 'Prom. CB (A)', 'Desv %', 'Diagnostico'];
  const rows = stringsProblema.map((s, i) => [
    i + 1, s.equipo, s.stringId, s.amperios, s.promedioCaja, s.desvPct, s.diagnostico,
  ]);

  const ws = XLSX.utils.aoa_to_sheet([encabezados, ...rows]);

  encabezados.forEach((_, ci) => {
    const cell = ws[XLSX.utils.encode_cell({ r: 0, c: ci })];
    if (cell) cell.s = STYLES.encabezadoRojo;
  });

  rows.forEach((_, ri) => {
    const s = stringsProblema[ri];
    encabezados.forEach((_, ci) => {
      const cell = ws[XLSX.utils.encode_cell({ r: ri + 1, c: ci })];
      if (!cell) return;
      const n = s.diagnostico.toUpperCase().replace(/Í/g, 'I');
      if (n.includes('CRITICO') || n.includes('OC (0A)') || n.includes('SOBRE')) cell.s = STYLES.celdaRoja;
      else if (n.includes('ALERTA')) cell.s = STYLES.celdaAmarilla;
      else cell.s = STYLES.celda;
    });
  });

  ws['!cols'] = [
    { wch: 6 }, { wch: 24 }, { wch: 14 }, { wch: 10 }, { wch: 14 }, { wch: 10 }, { wch: 30 },
  ];

  return ws;
}

/* ══════════════════════════════════════════════════════════════════
   HOJA 4: FALLAS
   ══════════════════════════════════════════════════════════════════ */

function crearHojaFallas(datos: DatosInforme): XLSX.WorkSheet {
  const { fallas } = datos;

  const encabezados = ['Fecha', 'Inversor', 'Caja', 'String', 'Polaridad', 'Amperios', 'Tipo', 'Nota', 'Tecnico', 'Estado'];
  const rows = fallas.map((f) => {
    const resuelta = f?.resuelta;
    const estado = resuelta === true ? 'Resuelta' : resuelta === false ? 'Activa' : 'Registrada';
    return [
      cs(f, 'fecha') || '',
      cs(f, 'inversor') || cs(f, 'inversorId') || '',
      cs(f, 'caja') || cs(f, 'cajaId') || '',
      cs(f, 'string') || cs(f, 'stringId') || '',
      cs(f, 'polaridad') || '',
      f?.amperios ?? '',
      cs(f, 'tipo') || 'Fusible operado',
      cs(f, 'nota') || '',
      cs(f, 'tecnico') || '',
      estado,
    ];
  });

  const ws = XLSX.utils.aoa_to_sheet([encabezados, ...rows]);

  encabezados.forEach((_, ci) => {
    const cell = ws[XLSX.utils.encode_cell({ r: 0, c: ci })];
    if (cell) cell.s = STYLES.encabezadoRojo;
  });

  rows.forEach((_, ri) => {
    const f = fallas[ri];
    encabezados.forEach((_, ci) => {
      const cell = ws[XLSX.utils.encode_cell({ r: ri + 1, c: ci })];
      if (!cell) return;
      if (f?.resuelta === false) cell.s = STYLES.celdaRoja;
      else if (f?.resuelta === true) cell.s = STYLES.celdaVerde;
      else if (ri % 2 === 0) cell.s = STYLES.celdaGris;
      else cell.s = STYLES.celda;
    });
  });

  ws['!cols'] = [
    { wch: 14 }, { wch: 12 }, { wch: 10 }, { wch: 14 }, { wch: 12 }, { wch: 10 }, { wch: 20 }, { wch: 30 }, { wch: 16 }, { wch: 12 },
  ];

  return ws;
}

/* ══════════════════════════════════════════════════════════════════
   HOJA 5: RECURRENCIA
   ══════════════════════════════════════════════════════════════════ */

function crearHojaRecurrencia(datos: DatosInforme): XLSX.WorkSheet {
  const { recurrencia, topCB } = datos;

  // Sección recurrencia
  const encRec = ['Ubicacion', 'N Fallas', 'Categoria', 'Primera Falla', 'Ultima Falla', 'MTBF (dias)'];
  const rowsRec = recurrencia.map((r) => [
    r.ubicacion, r.nFallas, r.categoria, r.primeraFalla, r.ultimaFalla, r.mtbfDias ?? '-',
  ]);

  let fila = 1;
  const ws = XLSX.utils.aoa_to_sheet([[]]);

  // Título
  XLSX.utils.sheet_add_aoa(ws, [['RECURRENCIA DE FALLAS']], { origin: 'A1' });
  ws['A1'].s = STYLES.seccionTitulo;
  ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 5 } }];

  XLSX.utils.sheet_add_aoa(ws, [encRec], { origin: 'A3' });
  XLSX.utils.sheet_add_aoa(ws, rowsRec, { origin: 'A4' });

  encRec.forEach((_, ci) => {
    const cell = ws[XLSX.utils.encode_cell({ r: 2, c: ci })];
    if (cell) cell.s = STYLES.encabezadoDorado;
  });

  rowsRec.forEach((_, ri) => {
    const r = recurrencia[ri];
    encRec.forEach((_, ci) => {
      const cell = ws[XLSX.utils.encode_cell({ r: ri + 3, c: ci })];
      if (!cell) return;
      if (r.nFallas >= 5) cell.s = STYLES.celdaRoja;
      else if (r.nFallas >= 3) cell.s = STYLES.celdaAmarilla;
      else if (ri % 2 === 0) cell.s = STYLES.celdaGris;
      else cell.s = STYLES.celda;
    });
  });

  // Sección Top CB
  const inicioTop = rowsRec.length + 5;
  XLSX.utils.sheet_add_aoa(ws, [['TOP CAJAS CON MAS FALLAS']], { origin: `A${inicioTop}` });
  ws[XLSX.utils.encode_cell({ r: inicioTop - 1, c: 0 })].s = STYLES.seccionTitulo;
  ws['!merges'].push({ s: { r: inicioTop - 1, c: 0 }, e: { r: inicioTop - 1, c: 4 } });

  const encTop = ['#', 'Inversor', 'Caja', 'Fallas', 'Strings Afect.', '% Total'];
  XLSX.utils.sheet_add_aoa(ws, [encTop], { origin: `A${inicioTop + 1}` });

  const rowsTop = topCB.map((t, i) => [i + 1, t.inversor, t.caja, t.nFallas, t.stringsAfectados, t.pctTotal]);
  XLSX.utils.sheet_add_aoa(ws, rowsTop, { origin: `A${inicioTop + 2}` });

  encTop.forEach((_, ci) => {
    const cell = ws[XLSX.utils.encode_cell({ r: inicioTop, c: ci })];
    if (cell) cell.s = STYLES.encabezado;
  });

  rowsTop.forEach((_, ri) => {
    encTop.forEach((_, ci) => {
      const cell = ws[XLSX.utils.encode_cell({ r: inicioTop + 1 + ri, c: ci })];
      if (cell) {
        cell.s = ri % 2 === 0 ? STYLES.celdaGris : STYLES.celda;
      }
    });
  });

  ws['!cols'] = [
    { wch: 30 }, { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 16 },
  ];

  return ws;
}

/* ══════════════════════════════════════════════════════════════════
   HOJA 6: DATOS COMPLETOS MEDICIONES
   ══════════════════════════════════════════════════════════════════ */

function crearHojaMediciones(datos: DatosInforme): XLSX.WorkSheet {
  const { mediciones } = datos;

  const encabezados = ['Fecha', 'Equipo', 'String', 'Amperios (A)', 'Irradiancia (W/m2)', 'Diagnostico', 'Tecnico'];
  const rows = mediciones.map((m) => [
    cs(m, 'fecha') || '',
    cs(m, 'equipo') || '',
    cs(m, 'stringId') || cs(m, 'string_id') || cs(m, 'string') || '',
    m?.amperios ?? '',
    m?.irradiancia ?? '',
    cs(m, 'diagnostico') || '',
    cs(m, 'tecnico') || '',
  ]);

  const ws = XLSX.utils.aoa_to_sheet([encabezados, ...rows]);

  encabezados.forEach((_, ci) => {
    const cell = ws[XLSX.utils.encode_cell({ r: 0, c: ci })];
    if (cell) cell.s = STYLES.encabezado;
  });

  rows.forEach((_, ri) => {
    const m = mediciones[ri];
    encabezados.forEach((_, ci) => {
      const cell = ws[XLSX.utils.encode_cell({ r: ri + 1, c: ci })];
      if (!cell) return;
      const d = cs(m, 'diagnostico').toUpperCase().replace(/Í/g, 'I');
      if (d.includes('CRITICO') || d.includes('OC (0A)') || d.includes('SOBRE')) cell.s = STYLES.celdaRoja;
      else if (d.includes('ALERTA')) cell.s = STYLES.celdaAmarilla;
      else if (ri % 2 === 0) cell.s = STYLES.celdaGris;
      else cell.s = STYLES.celda;
    });
  });

  ws['!cols'] = [
    { wch: 16 }, { wch: 22 }, { wch: 14 }, { wch: 14 }, { wch: 18 }, { wch: 20 }, { wch: 18 },
  ];

  return ws;
}

/* ══════════════════════════════════════════════════════════════════
   FUNCIÓN PRINCIPAL DE EXPORTACIÓN
   ══════════════════════════════════════════════════════════════════ */

export function generarExcel(datos: DatosInforme): Blob {
  const wb = XLSX.utils.book_new();
  const nombre = cs(datos.planta, 'nombre') || 'Planta';
  const tipoStr = datos.filtros.tipo === 'fusibles' ? 'Fusibles' : 'Campana';

  // Hoja 1: Resumen
  XLSX.utils.book_append_sheet(wb, crearHojaResumen(datos), 'Resumen');

  // Hoja 2: Resumen por CB
  if (datos.resumenCB.length > 0) {
    XLSX.utils.book_append_sheet(wb, crearHojaResumenCB(datos), 'Resumen CB');
  }

  // Hoja 3: Strings fuera de rango
  XLSX.utils.book_append_sheet(wb, crearHojaStringsProblema(datos), 'Strings Problema');

  // Hoja 4: Fallas
  if (datos.fallas.length > 0) {
    XLSX.utils.book_append_sheet(wb, crearHojaFallas(datos), 'Fallas');
  }

  // Hoja 5: Recurrencia
  if (datos.recurrencia.length > 0 || datos.topCB.length > 0) {
    XLSX.utils.book_append_sheet(wb, crearHojaRecurrencia(datos), 'Recurrencia');
  }

  // Hoja 6: Datos completos mediciones
  if (datos.filtros.tipo === 'campana' && datos.mediciones.length > 0) {
    XLSX.utils.book_append_sheet(wb, crearHojaMediciones(datos), 'Mediciones');
  }

  // Generar archivo
  const buffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}