// src/lib/pdf-generator.ts
// Generador de PDF profesional para informes de plantas fotovoltaicas

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  DatosInforme,
  EstadisticasInforme,
  ResumenCBInforme,
  StringProblemaInforme,
  RecurrenciaInforme,
  TopCBInforme,
} from './report-generator';
import type { AnalisisIA } from './ai-analyzer';

/* ══════════════════════════════════════════════════════════════════
   COLORES CORPORATIVOS
   ══════════════════════════════════════════════════════════════════ */

const AZUL: [number, number, number] = [26, 58, 92];
const AZUL_MEDIO: [number, number, number] = [46, 109, 164];
const DORADO: [number, number, number] = [244, 196, 48];
const VERDE: [number, number, number] = [30, 132, 73];
const ROJO: [number, number, number] = [192, 57, 43];
const AMARILLO: [number, number, number] = [218, 165, 32];
const GRIS: [number, number, number] = [120, 120, 120];
const BLANCO: [number, number, number] = [255, 255, 255];
const GRIS_CLARO: [number, number, number] = [240, 244, 248];

/* ══════════════════════════════════════════════════════════════════
   HELPERS
   ══════════════════════════════════════════════════════════════════ */

function cs(obj: any, key: string): string {
  const v = obj?.[key];
  return typeof v === 'string' ? v : '';
}

function color(c: [number, number, number]): string {
  return `${c[0]}, ${c[1]}, ${c[2]}`;
}

function esCritico(diag: string): boolean {
  const n = diag.toUpperCase().replace(/Í/g, 'I').replace(/É/g, 'E');
  return n.includes('CRITICO') || n.includes('OC (0A)') || n.includes('SOBRE-CORRIENTE');
}

function tableFinalY(doc: jsPDF, fallback: number): number {
  return (doc as any).lastAutoTable?.finalY ?? fallback;
}

function asegurarEspacio(doc: jsPDF, curY: number, needed: number): number {
  if (curY + needed > 265) {
    doc.addPage();
    return 20;
  }
  return curY;
}

/* ══════════════════════════════════════════════════════════════════
   PRIMITIVAS DE DIBUJO
   ══════════════════════════════════════════════════════════════════ */

function dibujarTituloSeccion(
  doc: jsPDF,
  texto: string,
  y: number,
  c: [number, number, number] = AZUL,
): number {
  doc.setFillColor(c[0], c[1], c[2]);
  doc.rect(10, y, 190, 8, 'F');
  doc.setTextColor(...BLANCO);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(texto, 14, y + 5.5);
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  return y + 12;
}

function dibujarKPIs(
  doc: jsPDF,
  y: number,
  items: { label: string; value: string | number; color: [number, number, number] }[],
): number {
  const boxW = items.length <= 4 ? 38 : 30;
  const boxH = 16;
  const gap = 3;
  const totalW = items.length * boxW + (items.length - 1) * gap;
  const sx = (210 - totalW) / 2;

  items.forEach((item, i) => {
    const x = sx + i * (boxW + gap);
    doc.setFillColor(item.color[0], item.color[1], item.color[2]);
    doc.roundedRect(x, y, boxW, boxH, 2, 2, 'F');
    doc.setTextColor(...BLANCO);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(String(item.value), x + boxW / 2, y + 6.5, { align: 'center' });
    doc.setFontSize(6);
    doc.setFont('helvetica', 'normal');
    doc.text(item.label, x + boxW / 2, y + 12.5, { align: 'center' });
  });

  doc.setTextColor(0, 0, 0);
  return y + boxH + 6;
}

function dibujarSemaforo(
  doc: jsPDF,
  y: number,
  normales: number,
  alertas: number,
  criticos: number,
  total: number,
): number {
  if (total === 0) return y + 2;

  const barW = 58;
  const barH = 8;
  const gap = 3;
  const totalW = 3 * barW + 2 * gap;
  const sx = (210 - totalW) / 2;

  const barras: { label: string; color: [number, number, number] }[] = [
    { label: `NORMAL: ${normales} (${((normales / total) * 100).toFixed(1)}%)`, color: VERDE },
    { label: `ALERTA: ${alertas} (${((alertas / total) * 100).toFixed(1)}%)`, color: AMARILLO },
    { label: `CRITICO: ${criticos} (${((criticos / total) * 100).toFixed(1)}%)`, color: ROJO },
  ];

  barras.forEach((bar, i) => {
    const x = sx + i * (barW + gap);
    doc.setFillColor(bar.color[0], bar.color[1], bar.color[2]);
    doc.roundedRect(x, y, barW, barH, 1.5, 1.5, 'F');
    doc.setTextColor(...BLANCO);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.text(bar.label, x + barW / 2, y + 5, { align: 'center' });
  });

  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  return y + barH + 6;
}

function dibujarTextoWrap(
  doc: jsPDF,
  texto: string,
  x: number,
  y: number,
  maxW: number,
  fontSize: number = 9,
): number {
  doc.setFontSize(fontSize);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(50, 50, 50);
  const lines = doc.splitTextToSize(texto, maxW);
  doc.text(lines, x, y);
  return y + lines.length * (fontSize * 0.42) + 3;
}

/* ══════════════════════════════════════════════════════════════════
   PÁGINAS DEL PDF
   ══════════════════════════════════════════════════════════════════ */

function paginaPortada(doc: jsPDF, datos: DatosInforme) {
  const { planta, estadisticas, filtros, periodoStr, fechaGeneracion } = datos;

  // Banner azul
  doc.setFillColor(...AZUL);
  doc.rect(0, 15, 210, 40, 'F');

  // Línea dorada
  doc.setFillColor(...DORADO);
  doc.rect(0, 52, 210, 3, 'F');

  // Título
  doc.setTextColor(...BLANCO);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  const tipoStr = filtros.tipo === 'fusibles' ? 'FUSIBLES OPERADOS' : 'MEDICIONES DE STRINGS';
  doc.text(`INFORME TECNICO DE ${tipoStr}`, 105, 30, { align: 'center' });

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  const capacidad = cs(planta, 'capacidad') || cs(planta, 'potencia') || '';
  doc.text(
    `S-energy Spa  |  PMGD Solar - ${cs(planta, 'nombre') || 'Planta'}${capacidad ? `  |  ${capacidad}` : ''}`,
    105, 43, { align: 'center' },
  );

  doc.setTextColor(0, 0, 0);
  let curY = 62;

  // Tabla de datos del proyecto
  const configElec = planta?.config_electrica;
  const nInv = Array.isArray(configElec) ? configElec.length : 0;

  autoTable(doc, {
    startY: curY,
    head: [
      [
        { content: 'DATOS DEL PROYECTO', colSpan: 2, styles: { fillColor: AZUL, textColor: BLANCO, fontStyle: 'bold', fontSize: 9, halign: 'center' } },
        { content: 'CONFIGURACION', colSpan: 2, styles: { fillColor: AZUL, textColor: BLANCO, fontStyle: 'bold', fontSize: 9, halign: 'center' } },
      ],
    ],
    body: [
      [
        { content: 'Planta', styles: { fontStyle: 'bold' } },
        cs(planta, 'nombre') || '-',
        { content: 'Inversores', styles: { fontStyle: 'bold' } },
        String(nInv),
      ],
      [
        { content: 'Capacidad', styles: { fontStyle: 'bold' } },
        capacidad || '-',
        { content: 'Paneles/string', styles: { fontStyle: 'bold' } },
        cs(planta, 'panels_por_string') || cs(planta, 'panelesPorString') || '-',
      ],
      [
        { content: 'Ubicacion', styles: { fontStyle: 'bold' } },
        cs(planta, 'ubicacion') || '-',
        { content: 'Modulo FV', styles: { fontStyle: 'bold' } },
        cs(planta, 'modulo') || cs(planta, 'moduloFV') || '-',
      ],
      [
        { content: 'Periodo', styles: { fontStyle: 'bold' } },
        periodoStr,
        { content: 'Empresa', styles: { fontStyle: 'bold' } },
        cs(planta, 'empresa') || 'S-energy Spa',
      ],
      [
        { content: 'Tecnico', styles: { fontStyle: 'bold' } },
        filtros.tecnico || 'Todos',
        { content: 'Fecha informe', styles: { fontStyle: 'bold' } },
        fechaGeneracion,
      ],
    ],
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 3, font: 'helvetica' },
    columnStyles: {
      0: { cellWidth: 30, fontStyle: 'bold' },
      1: { cellWidth: 62 },
      2: { cellWidth: 30, fontStyle: 'bold' },
      3: { cellWidth: 62 },
    },
    margin: { left: 10, right: 10 },
  });

  curY = tableFinalY(doc, curY + 50) + 12;

  // KPIs
  curY = dibujarKPIs(doc, curY, [
    { label: 'Total Strings', value: estadisticas.totalMeds, color: AZUL },
    { label: 'NORMAL', value: estadisticas.normales, color: VERDE },
    { label: 'ALERTA', value: estadisticas.alertas, color: AMARILLO },
    { label: 'CRITICO', value: estadisticas.criticos, color: ROJO },
  ]);

  // Semaforo
  curY = asegurarEspacio(doc, curY, 25);
  dibujarSemaforo(doc, curY, estadisticas.normales, estadisticas.alertas, estadisticas.criticos, estadisticas.totalMeds);
  curY += 12;

  // KPIs fallas
  if (filtros.tipo === 'fusibles' || estadisticas.totalFallas > 0) {
    curY = dibujarKPIs(doc, curY, [
      { label: 'Total Fallas', value: estadisticas.totalFallas, color: ROJO },
      { label: 'Activas', value: estadisticas.fallasActivas, color: ROJO },
      { label: 'Resueltas', value: estadisticas.fallasResueltas, color: VERDE },
      { label: 'Recurrencia', value: estadisticas.conRecurrencia, color: AMARILLO },
    ]);
  }

  // KPIs adicionales campana
  if (filtros.tipo === 'campana') {
    curY = asegurarEspacio(doc, curY, 25);
    curY = dibujarKPIs(doc, curY, [
      { label: 'I Media', value: `${estadisticas.iMedia.toFixed(2)} A`, color: AZUL_MEDIO },
      { label: 'I Min', value: `${estadisticas.iMin.toFixed(2)} A`, color: AZUL },
      { label: 'I Max', value: `${estadisticas.iMax.toFixed(2)} A`, color: AZUL },
      { label: 'Salud', value: `${estadisticas.salud.toFixed(1)}%`, color: VERDE },
    ]);
  }
}

function paginaAnalisisEjecutivo(doc: jsPDF, datos: DatosInforme) {
  const { estadisticas, analisisIA, filtros } = datos;

  doc.addPage();
  let curY = 20;

  curY = dibujarTituloSeccion(doc, '1. ANALISIS EJECUTIVO', curY, AZUL);

  // Resumen ejecutivo
  const texto = analisisIA?.resumen_ejecutivo || generarResumenAutomatico(datos);
  curY = dibujarTextoWrap(doc, texto, 10, curY, 190, 9);
  curY += 6;

  // Diagnostico strings
  if (filtros.tipo === 'campana' && analisisIA?.diagnostico_strings) {
    curY = asegurarEspacio(doc, curY, 40);
    curY = dibujarTituloSeccion(doc, 'DIAGNOSTICO DE STRINGS', curY, AZUL_MEDIO);
    curY = dibujarTextoWrap(doc, analisisIA.diagnostico_strings, 10, curY, 190, 9);
    curY += 6;
  }

  // Diagnostico fusibles
  if (analisisIA?.diagnostico_fusibles) {
    curY = asegurarEspacio(doc, curY, 40);
    curY = dibujarTituloSeccion(doc, 'DIAGNOSTICO DE FUSIBLES', curY, ROJO);
    curY = dibujarTextoWrap(doc, analisisIA.diagnostico_fusibles, 10, curY, 190, 9);
    curY += 6;
  }

  // Tendencias
  if (analisisIA?.tendencias) {
    curY = asegurarEspacio(doc, curY, 40);
    curY = dibujarTituloSeccion(doc, 'TENDENCIAS', curY, AZUL_MEDIO);
    curY = dibujarTextoWrap(doc, analisisIA.tendencias, 10, curY, 190, 9);
    curY += 6;
  }
}

function paginaStringsProblema(doc: jsPDF, datos: DatosInforme) {
  const { stringsProblema } = datos;

  doc.addPage();
  let curY = 20;

  curY = dibujarTituloSeccion(
    doc,
    `2. STRINGS FUERA DE RANGO - ${stringsProblema.length} identificados`,
    curY,
    ROJO,
  );

  if (stringsProblema.length === 0) {
    doc.setFillColor(...VERDE);
    doc.roundedRect(35, curY, 140, 14, 4, 4, 'F');
    doc.setTextColor(...BLANCO);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('No se detectaron desviaciones criticas', 105, curY + 9, { align: 'center' });
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');
    return;
  }

  autoTable(doc, {
    startY: curY,
    head: [['#', 'Equipo', 'String', 'I (A)', 'Prom.CB', 'Desv %', 'Estado']],
    body: stringsProblema.map((s, i) => [
      i + 1,
      s.equipo,
      s.stringId,
      s.amperios.toFixed(2),
      s.promedioCaja.toFixed(2),
      `${s.desvPct.toFixed(1)}%`,
      s.diagnostico,
    ]),
    theme: 'plain',
    headStyles: {
      fillColor: ROJO, textColor: BLANCO, fontStyle: 'bold', fontSize: 7.5, halign: 'center',
    },
    bodyStyles: { fontSize: 7, font: 'helvetica' },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 28 },
      2: { cellWidth: 18 },
      3: { cellWidth: 18, halign: 'right' },
      4: { cellWidth: 20, halign: 'right' },
      5: { cellWidth: 18, halign: 'right' },
      6: { cellWidth: 36 },
    },
    margin: { left: 10, right: 10 },
    didParseCell(data) {
      if (data.section === 'body') {
        const s = stringsProblema[data.row.index];
        if (!s) return;
        if (esCritico(s.diagnostico)) {
          data.cell.styles.fillColor = [255, 210, 210];
          data.cell.styles.textColor = [139, 0, 0];
        } else if (s.diagnostico.toUpperCase().includes('ALERTA')) {
          data.cell.styles.fillColor = [255, 248, 210];
        }
      }
    },
  });
}

function paginaResumenCB(doc: jsPDF, datos: DatosInforme) {
  const { resumenCB, estadisticas } = datos;

  doc.addPage();
  let curY = 20;

  curY = dibujarTituloSeccion(doc, '3. CORRIENTE MEDIA POR CAJA DE CONEXION', curY, AZUL);

  // Semaforo
  curY = dibujarSemaforo(doc, curY, estadisticas.normales, estadisticas.alertas, estadisticas.criticos, estadisticas.totalMeds);
  curY += 4;

  if (resumenCB.length === 0) {
    doc.setFontSize(10);
    doc.text('No hay datos de cajas de conexion.', 105, curY, { align: 'center' });
    return;
  }

  autoTable(doc, {
    startY: curY,
    head: [['Equipo', 'N Strings', 'I Media', 'I Min', 'I Max', 'Desv %', 'Alertas', 'Criticos']],
    body: resumenCB.map((cb) => [
      cb.equipo,
      cb.nStrings,
      `${cb.iMedia.toFixed(2)} A`,
      `${cb.iMin.toFixed(2)} A`,
      `${cb.iMax.toFixed(2)} A`,
      `${cb.desvGlobalPct.toFixed(1)}%`,
      cb.nAlertas,
      cb.nCriticos,
    ]),
    theme: 'plain',
    headStyles: {
      fillColor: AZUL, textColor: BLANCO, fontStyle: 'bold', fontSize: 8, halign: 'center',
    },
    bodyStyles: { fontSize: 7.5, font: 'helvetica' },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 18, halign: 'center' },
      2: { cellWidth: 22, halign: 'right' },
      3: { cellWidth: 20, halign: 'right' },
      4: { cellWidth: 20, halign: 'right' },
      5: { cellWidth: 20, halign: 'right' },
      6: { cellWidth: 18, halign: 'center' },
      7: { cellWidth: 18, halign: 'center' },
    },
    margin: { left: 10, right: 10 },
    didParseCell(data) {
      if (data.section === 'body') {
        const cb = resumenCB[data.row.index];
        if (!cb) return;
        if (cb.nCriticos > 0) {
          data.cell.styles.fillColor = [255, 210, 210];
        } else if (cb.nAlertas > 0) {
          data.cell.styles.fillColor = [255, 248, 210];
        } else if (data.row.index % 2 === 0) {
          data.cell.styles.fillColor = GRIS_CLARO;
        }
      }
    },
  });
}

function paginaFallas(doc: jsPDF, datos: DatosInforme) {
  const { fallas, recurrencia, topCB, estadisticas, filtros } = datos;

  if (fallas.length === 0 && filtros.tipo === 'campana') return;

  doc.addPage();
  let curY = 20;

  curY = dibujarTituloSeccion(doc, '4. INFORME DE FALLAS / FUSIBLES OPERADOS', curY, ROJO);

  // KPIs fallas
  curY = dibujarKPIs(doc, curY, [
    { label: 'Total Fallas', value: estadisticas.totalFallas, color: ROJO },
    { label: 'Activas', value: estadisticas.fallasActivas, color: ROJO },
    { label: 'Resueltas', value: estadisticas.fallasResueltas, color: VERDE },
    { label: 'Strings afect.', value: estadisticas.stringsAfectados, color: AZUL },
  ]);

  // Tabla de fallas
  if (fallas.length > 0) {
    curY += 2;

    autoTable(doc, {
      startY: curY,
      head: [['Fecha', 'Inv', 'Caja', 'String', 'Pol.', 'A', 'Tipo', 'Nota']],
      body: fallas.map((f) => [
        cs(f, 'fecha') || '-',
        cs(f, 'inversor') || cs(f, 'inversorId') || '-',
        cs(f, 'caja') || cs(f, 'cajaId') || '-',
        cs(f, 'string') || cs(f, 'stringId') || '-',
        cs(f, 'polaridad') || '-',
        f?.amperios != null ? (f.amperios as number).toFixed(2) : '-',
        cs(f, 'tipo') || 'Fusible operado',
        cs(f, 'nota') || '-',
      ]),
      theme: 'plain',
      headStyles: {
        fillColor: ROJO, textColor: BLANCO, fontStyle: 'bold', fontSize: 7.5, halign: 'center',
      },
      bodyStyles: { fontSize: 7, font: 'helvetica' },
      columnStyles: {
        0: { cellWidth: 24 },
        1: { cellWidth: 16 },
        2: { cellWidth: 18 },
        3: { cellWidth: 18 },
        4: { cellWidth: 12 },
        5: { cellWidth: 14, halign: 'right' },
        6: { cellWidth: 36 },
        7: { cellWidth: 48 },
      },
      margin: { left: 8, right: 8 },
      alternateRowStyles: { fillColor: [252, 240, 240] },
    });

    curY = tableFinalY(doc, curY + 30) + 8;
  }

  // Recurrencia
  if (recurrencia.length > 0) {
    curY = asegurarEspacio(doc, curY, 45);
    curY = dibujarTituloSeccion(doc, 'RECURRENCIA DE FALLAS', curY, AMARILLO);

    autoTable(doc, {
      startY: curY,
      head: [['Ubicacion', 'Fallas', 'Categoria', 'Primera', 'Ultima', 'MTBF (dias)']],
      body: recurrencia.map((r) => [
        r.ubicacion,
        r.nFallas,
        r.categoria,
        r.primeraFalla,
        r.ultimaFalla,
        r.mtbfDias != null ? String(r.mtbfDias) : '-',
      ]),
      theme: 'grid',
      headStyles: {
        fillColor: AMARILLO, textColor: [40, 40, 40], fontStyle: 'bold', fontSize: 7.5, halign: 'center',
      },
      bodyStyles: { fontSize: 7, font: 'helvetica' },
      columnStyles: {
        0: { cellWidth: 42 },
        1: { cellWidth: 16, halign: 'center' },
        2: { cellWidth: 30 },
        3: { cellWidth: 24 },
        4: { cellWidth: 24 },
        5: { cellWidth: 24, halign: 'center' },
      },
      margin: { left: 10, right: 10 },
      didParseCell(data) {
        if (data.section === 'body') {
          const r = recurrencia[data.row.index];
          if (r && r.nFallas >= 5) data.cell.styles.fillColor = [255, 210, 210];
          else if (r && r.nFallas >= 3) data.cell.styles.fillColor = [255, 248, 210];
        }
      },
    });

    curY = tableFinalY(doc, curY + 30) + 8;
  }

  // Top CB
  if (topCB.length > 0) {
    curY = asegurarEspacio(doc, curY, 40);
    curY = dibujarTituloSeccion(doc, 'TOP CAJAS CON MAS FALLAS', curY, AZUL);

    autoTable(doc, {
      startY: curY,
      head: [['#', 'Inversor', 'Caja', 'Fallas', 'Strings Afect.', '% Total']],
      body: topCB.map((t, i) => [
        i + 1,
        t.inversor,
        t.caja,
        t.nFallas,
        t.stringsAfectados,
        `${t.pctTotal.toFixed(1)}%`,
      ]),
      theme: 'grid',
      headStyles: {
        fillColor: AZUL, textColor: BLANCO, fontStyle: 'bold', fontSize: 8, halign: 'center',
      },
      bodyStyles: { fontSize: 7.5, font: 'helvetica' },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        1: { cellWidth: 24 },
        2: { cellWidth: 20 },
        3: { cellWidth: 22, halign: 'center' },
        4: { cellWidth: 28, halign: 'center' },
        5: { cellWidth: 22, halign: 'right' },
      },
      margin: { left: 10, right: 10 },
      alternateRowStyles: { fillColor: GRIS_CLARO },
    });
  }
}

function paginaRecomendaciones(doc: jsPDF, datos: DatosInforme) {
  const { analisisIA, estadisticas } = datos;

  doc.addPage();
  let curY = 20;

  curY = dibujarTituloSeccion(doc, '5. RECOMENDACIONES', curY, VERDE);

  const recs = analisisIA?.recomendaciones || '';
  const alertas = analisisIA?.alertas || [];

  // Alertas
  if (alertas.length > 0) {
    curY = dibujarTituloSeccion(doc, 'ALERTAS', curY, ROJO);
    alertas.forEach((alerta) => {
      curY = asegurarEspacio(doc, curY, 15);
      doc.setFillColor(255, 235, 235);
      doc.roundedRect(12, curY, 186, 10, 2, 2, 'F');
      doc.setTextColor(139, 0, 0);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.text(alerta, 16, curY + 6.5, { maxWidth: 178 });
      curY += 13;
    });
    curY += 4;
  }

  // Recomendaciones
  if (recs) {
    curY = asegurarEspacio(doc, curY, 20);
    const lineas = recs.split('\n').filter((l) => l.trim().length > 0);

    lineas.forEach((linea) => {
      curY = asegurarEspacio(doc, curY, 18);
      const limpio = linea.replace(/^[-*]\s*/, '').trim();
      if (!limpio) return;

      // Determinar color por prioridad
      const n = limpio.toUpperCase();
      let color: [number, number, number] = AZUL_MEDIO;
      if (n.startsWith('[ALTA]') || n.startsWith('[CRITICA]')) color = ROJO;
      else if (n.startsWith('[MEDIA]')) color = AMARILLO;
      else if (n.startsWith('[BAJA]')) color = VERDE;

      doc.setFillColor(color[0], color[1], color[2]);
      doc.roundedRect(12, curY, 3, 12, 1, 1, 'F');
      doc.setTextColor(40, 40, 40);
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.text(limpio, 18, curY + 4, { maxWidth: 180 });
      curY += 16;
    });
  } else {
    // Recomendaciones por defecto
    const defaults = [
      'Realizar mediciones termograficas para complementar el diagnostico electrico.',
      'Verificar el estado de fusibles DC en las cajas de conexion (norma UIE 8.14).',
      'Revisar la correcta conexion a tierra del array FV segun NCh Elec 2020.',
      'Continuar con el programa de mediciones periodicas segun NTP 370/371.',
    ];
    defaults.forEach((rec) => {
      curY = asegurarEspacio(doc, curY, 15);
      doc.setFillColor(...AZUL_MEDIO);
      doc.roundedRect(12, curY, 3, 12, 1, 1, 'F');
      doc.setTextColor(40, 40, 40);
      doc.setFontSize(8.5);
      doc.text(rec, 18, curY + 4, { maxWidth: 180 });
      curY += 16;
    });
  }

  // Indice de salud final
  curY = asegurarEspacio(doc, curY + 8, 30);
  const saludColor: [number, number, number] = estadisticas.salud >= 90 ? VERDE : estadisticas.salud >= 70 ? AMARILLO : ROJO;
  doc.setFillColor(saludColor[0], saludColor[1], saludColor[2]);
  doc.roundedRect(40, curY, 130, 20, 4, 4, 'F');
  doc.setTextColor(...BLANCO);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`INDICE DE SALUD: ${estadisticas.salud.toFixed(1)}%`, 105, curY + 9, { align: 'center' });
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  const saludMsg = estadisticas.salud >= 90 ? 'Estado optimo de la planta' : estadisticas.salud >= 70 ? 'Se requieren acciones de mantenimiento' : 'Atencion inmediata requerida';
  doc.text(saludMsg, 105, curY + 16, { align: 'center' });
}

function paginaDatosCompletos(doc: jsPDF, datos: DatosInforme) {
  const { mediciones, fallas, filtros } = datos;

  // Tabla de mediciones
  if (filtros.tipo === 'campana' && mediciones.length > 0) {
    doc.addPage();
    let curY = 20;

    curY = dibujarTituloSeccion(doc, `ANEXO: DATOS COMPLETOS DE MEDICIONES (${mediciones.length})`, curY, AZUL);

    autoTable(doc, {
      startY: curY,
      head: [['Fecha', 'Equipo', 'String', 'I (A)', 'Irrad.', 'Diagnostico', 'Tecnico']],
      body: mediciones.map((m) => [
        cs(m, 'fecha') || '-',
        cs(m, 'equipo') || '-',
        cs(m, 'stringId') || cs(m, 'string_id') || cs(m, 'string') || '-',
        m?.amperios != null ? (m.amperios as number).toFixed(2) : '-',
        m?.irradiancia != null ? `${(m.irradiancia as number).toFixed(0)} W/m2` : '-',
        cs(m, 'diagnostico') || '-',
        cs(m, 'tecnico') || '-',
      ]),
      theme: 'plain',
      headStyles: {
        fillColor: AZUL, textColor: BLANCO, fontStyle: 'bold', fontSize: 7, halign: 'center',
      },
      bodyStyles: { fontSize: 6.5, font: 'helvetica' },
      columnStyles: {
        0: { cellWidth: 24 },
        1: { cellWidth: 28 },
        2: { cellWidth: 16 },
        3: { cellWidth: 16, halign: 'right' },
        4: { cellWidth: 22 },
        5: { cellWidth: 30 },
        6: { cellWidth: 28 },
      },
      margin: { left: 8, right: 8 },
      didParseCell(data) {
        if (data.section === 'body') {
          const m = mediciones[data.row.index];
          if (!m) return;
          const d = cs(m, 'diagnostico');
          if (esCritico(d)) {
            data.cell.styles.fillColor = [255, 215, 215];
          } else if (d.toUpperCase().includes('ALERTA')) {
            data.cell.styles.fillColor = [255, 250, 215];
          }
        }
      },
    });
  }

  // Tabla de fallas (si no se mostró en la sección principal)
  if (filtros.tipo === 'fusibles' && fallas.length > 0) {
    doc.addPage();
    let curY = 20;

    curY = dibujarTituloSeccion(doc, `ANEXO: DATOS COMPLETOS DE FALLAS (${fallas.length})`, curY, ROJO);

    autoTable(doc, {
      startY: curY,
      head: [['Fecha', 'Inv', 'Caja', 'String', 'Pol.', 'A', 'Tipo', 'Nota', 'Tecnico']],
      body: fallas.map((f) => [
        cs(f, 'fecha') || '-',
        cs(f, 'inversor') || cs(f, 'inversorId') || '-',
        cs(f, 'caja') || cs(f, 'cajaId') || '-',
        cs(f, 'string') || cs(f, 'stringId') || '-',
        cs(f, 'polaridad') || '-',
        f?.amperios != null ? (f.amperios as number).toFixed(2) : '-',
        cs(f, 'tipo') || '-',
        cs(f, 'nota') || '-',
        cs(f, 'tecnico') || '-',
      ]),
      theme: 'plain',
      headStyles: {
        fillColor: ROJO, textColor: BLANCO, fontStyle: 'bold', fontSize: 7, halign: 'center',
      },
      bodyStyles: { fontSize: 6.5, font: 'helvetica' },
      columnStyles: {
        0: { cellWidth: 22 },
        1: { cellWidth: 14 },
        2: { cellWidth: 14 },
        3: { cellWidth: 16 },
        4: { cellWidth: 10 },
        5: { cellWidth: 12, halign: 'right' },
        6: { cellWidth: 28 },
        7: { cellWidth: 42 },
        8: { cellWidth: 22 },
      },
      margin: { left: 8, right: 8 },
      alternateRowStyles: { fillColor: [252, 240, 240] },
    });
  }
}

/* ══════════════════════════════════════════════════════════════════
   RESUMEN AUTOMÁTICO (si no hay IA)
   ══════════════════════════════════════════════════════════════════ */

function generarResumenAutomatico(datos: DatosInforme): string {
  const { planta, estadisticas, filtros } = datos;
  const nombre = cs(planta, 'nombre') || 'Planta';
  const capacidad = cs(planta, 'capacidad') || cs(planta, 'potencia') || '';

  return (
    `Informe de ${filtros.tipo === 'fusibles' ? 'fusibles operados' : 'campana de mediciones'} ` +
    `para la planta "${nombre}"${capacidad ? ` (${capacidad})` : ''}. ` +
    `Se analizaron ${estadisticas.totalMeds} mediciones y ${estadisticas.totalFallas} registros de fallas ` +
    `en el periodo ${datos.periodoStr}. ` +
    `La corriente promedio es de ${estadisticas.iMedia.toFixed(2)} A ` +
    `(min: ${estadisticas.iMin.toFixed(2)} A, max: ${estadisticas.iMax.toFixed(2)} A). ` +
    `El indice de salud general es ${estadisticas.salud.toFixed(1)}%, ` +
    `con ${estadisticas.normales} strings normales, ${estadisticas.alertas} en alerta y ${estadisticas.criticos} criticos. ` +
    `Se identificaron ${estadisticas.stringsAfectados} strings con fallas, ` +
    `${estadisticas.conRecurrencia} de ellos con recurrencia.`
  );
}

/* ══════════════════════════════════════════════════════════════════
   CABECERAS Y PIES DE PÁGINA
   ══════════════════════════════════════════════════════════════════ */

function agregarCabecerasPies(doc: jsPDF, nombrePlanta: string) {
  const totalPaginas = doc.getNumberOfPages();

  for (let p = 1; p <= totalPaginas; p++) {
    doc.setPage(p);

    // Pie (todas las páginas)
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...GRIS);
    doc.text('S-energy Spa', 10, 287, { align: 'left' });
    doc.text('Informe confidencial', 105, 287, { align: 'center' });
    doc.text(`Pagina ${p} de ${totalPaginas}`, 200, 287, { align: 'right' });

    // Cabecera (página 2+)
    if (p > 1) {
      doc.setFontSize(7);
      doc.setTextColor(...GRIS);
      doc.text('Mundo Solar Suite', 200, 10, { align: 'right' });
      doc.text(`INFORME TECNICO PMGD - ${nombrePlanta}`, 105, 10, { align: 'center' });
      doc.setDrawColor(...AZUL);
      doc.setLineWidth(0.4);
      doc.line(10, 13, 200, 13);
    }
  }
}

/* ══════════════════════════════════════════════════════════════════
   FUNCIÓN PRINCIPAL DE EXPORTACIÓN
   ══════════════════════════════════════════════════════════════════ */

export function generarPDF(datos: DatosInforme): Blob {
  const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
  const nombrePlanta = cs(datos.planta, 'nombre') || 'Planta';

  // Generar todas las secciones
  paginaPortada(doc, datos);
  paginaAnalisisEjecutivo(doc, datos);
  paginaStringsProblema(doc, datos);
  paginaResumenCB(doc, datos);
  paginaFallas(doc, datos);
  paginaRecomendaciones(doc, datos);
  paginaDatosCompletos(doc, datos);

  // Cabeceras y pies en todas las páginas
  agregarCabecerasPies(doc, nombrePlanta);

  return doc.output('blob');
}