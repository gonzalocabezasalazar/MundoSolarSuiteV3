// src/lib/ai-analyzer.ts
// Motor de analisis con IA — consume /api/agente-ia (Gemini 2.5 Flash)
// Fallback autocontenido si la IA no esta disponible

/* ─── Tipos del modulo ─── */
export interface AnalisisIA {
  resumen_ejecutivo: string;
  diagnostico_strings: string;
  diagnostico_fusibles: string;
  tendencias: string;
  recomendaciones: string;
  alertas: string[];
}

export interface ParametrosAnalisis {
  planta: any;
  mediciones: any[];
  fallas: any[];
  fechaDesde: string;
  fechaHasta: string;
  tipo: 'fusibles' | 'campana';
}

/* ─── Helpers de acceso seguro ─── */
function cs(obj: any, key: string): string {
  const v = obj?.[key];
  return typeof v === 'string' ? v : '';
}

function cn(obj: any, key: string): number | null {
  const v = obj?.[key];
  return typeof v === 'number' ? v : null;
}

/* ─── Armar prompt dinamico ─── */
function armarPromptDinamico(params: ParametrosAnalisis): string {
  const { planta, mediciones, fallas, fechaDesde, fechaHasta, tipo } = params;

  let prompt = `INFORME DE ${tipo === 'fusibles' ? 'FUSIBLES OPERADOS' : 'CAMPAÑA DE MEDICIONES'}\n\n`;
  prompt += `PLANTA: ${cs(planta, 'nombre') || 'Sin nombre'}\n`;
  prompt += `EMPRESA: ${cs(planta, 'empresa') || 'S-energy Spa'}\n`;
  prompt += `UBICACION: ${cs(planta, 'ubicacion') || 'No especificada'}\n`;

  const capacidad = cs(planta, 'capacidad') || cs(planta, 'potencia') || cs(planta, 'potencia_kw');
  if (capacidad) prompt += `CAPACIDAD: ${capacidad}\n`;

  const paneles = cs(planta, 'panels_por_string') || cs(planta, 'panelesPorString');
  if (paneles) prompt += `PANELES POR STRING: ${paneles}\n`;

  const configElec = planta?.config_electrica;
  if (Array.isArray(configElec)) {
    prompt += `CANTIDAD DE INVERSORES: ${configElec.length}\n`;
  }

  prompt += `PERIODO: ${fechaDesde} a ${fechaHasta}\n\n`;

  // --- Mediciones ---
  prompt += `--- MEDICIONES (${mediciones.length} registros) ---\n`;

  if (mediciones.length > 0) {
    const porEquipo: Record<string, any[]> = {};
    mediciones.forEach((m) => {
      const key = cs(m, 'equipo') || cs(m, 'inversor') || 'Desconocido';
      if (!porEquipo[key]) porEquipo[key] = [];
      porEquipo[key].push(m);
    });

    Object.entries(porEquipo).forEach(([equipo, meds]) => {
      const amperios = meds.map((m) => cn(m, 'amperios')).filter((a): a is number => a !== null);
      const promedio = amperios.length > 0
        ? (amperios.reduce((s, a) => s + a, 0) / amperios.length).toFixed(2)
        : 'N/A';
      const max = amperios.length > 0 ? Math.max(...amperios) : 'N/A';
      const min = amperios.length > 0 ? Math.min(...amperios) : 'N/A';

      prompt += `\nEquipo: ${equipo}\n`;
      prompt += `  Mediciones: ${meds.length}\n`;
      prompt += `  Amperios promedio: ${promedio} A\n`;
      prompt += `  Amperios max: ${max} A\n`;
      prompt += `  Amperios min: ${min} A\n`;

      const conDiag = meds.filter((m) => cs(m, 'diagnostico').length > 0);
      if (conDiag.length > 0) {
        const porDiag: Record<string, number> = {};
        conDiag.forEach((m) => {
          const d = cs(m, 'diagnostico');
          porDiag[d] = (porDiag[d] || 0) + 1;
        });
        prompt += `  Diagnosticos: ${JSON.stringify(porDiag)}\n`;
      }

      const fechas = meds.map((m) => cs(m, 'fecha')).filter(Boolean).sort();
      if (fechas.length > 0) {
        prompt += `  Primera medicion: ${fechas[0]}\n`;
        prompt += `  Ultima medicion: ${fechas[fechas.length - 1]}\n`;
      }
    });
  } else {
    prompt += 'No hay datos de mediciones para el periodo seleccionado.\n';
  }

  // --- Fallas ---
  prompt += `\n--- FALLAS / FUSIBLES OPERADOS (${fallas.length} registros) ---\n`;

  if (fallas.length > 0) {
    const porString: Record<string, any[]> = {};
    fallas.forEach((f) => {
      const key = cs(f, 'string') || 'Sin string';
      if (!porString[key]) porString[key] = [];
      porString[key].push(f);
    });

    Object.entries(porString).forEach(([stringId, items]) => {
      const activas = items.filter((f) => f?.resuelta === false).length;
      const resueltas = items.filter((f) => f?.resuelta === true).length;
      const registradas = items.filter((f) => f?.resuelta === undefined).length;

      prompt += `\nString: ${stringId}\n`;
      prompt += `  Total fallas: ${items.length}\n`;
      prompt += `  Activas: ${activas}, Resueltas: ${resueltas}, Registradas: ${registradas}\n`;

      const tipos: Record<string, number> = {};
      items.forEach((f) => {
        const t = cs(f, 'tipo') || 'Fusible operado';
        tipos[t] = (tipos[t] || 0) + 1;
      });
      prompt += `  Tipos: ${JSON.stringify(tipos)}\n`;

      const fechas = items.map((f) => cs(f, 'fecha')).filter(Boolean).sort();
      if (fechas.length > 0) {
        prompt += `  Primera falla: ${fechas[0]}\n`;
        prompt += `  Ultima falla: ${fechas[fechas.length - 1]}\n`;
        if (fechas.length > 1) prompt += `  Recurrencia: ${items.length} evento(s) en el periodo\n`;
      }
    });
  } else {
    prompt += 'No hay datos de fallas para el periodo seleccionado.\n';
  }

  prompt += `\nCon base en los datos anteriores, genera un analisis tecnico completo en formato JSON.`;

  return prompt;
}

/* ─── Consultar IA via API route ─── */
async function consultarIA(prompt: string): Promise<string | null> {
  try {
    const response = await fetch('/api/agente-ia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });

    if (!response.ok) {
      console.warn('[ai-analyzer] Error HTTP:', response.status);
      return null;
    }

    const data = await response.json();
    return data.result || null;
  } catch (error) {
    console.warn('[ai-analyzer] Error al consultar IA:', error);
    return null;
  }
}

/* ─── Analisis con IA ─── */
export async function analizarConIA(params: ParametrosAnalisis): Promise<AnalisisIA> {
  const userPrompt = armarPromptDinamico(params);
  const respuesta = await consultarIA(userPrompt);

  if (!respuesta) {
    console.warn('[ai-analyzer] IA no disponible, usando fallback');
    return getAnalisisFallback(params);
  }

  return parsearRespuestaIA(respuesta);
}

/* ─── Parseo de respuesta ─── */
function parsearRespuestaIA(respuesta: string): AnalisisIA {
  try {
    const jsonMatch = respuesta.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        resumen_ejecutivo: parsed.resumen_ejecutivo || '',
        diagnostico_strings: parsed.diagnostico_strings || '',
        diagnostico_fusibles: parsed.diagnostico_fusibles || '',
        tendencias: parsed.tendencias || '',
        recomendaciones: parsed.recomendaciones || '',
        alertas: Array.isArray(parsed.alertas) ? parsed.alertas : [],
      };
    }
  } catch {
    console.warn('[ai-analyzer] No se pudo parsear JSON, usando texto directo');
  }

  return {
    resumen_ejecutivo: respuesta,
    diagnostico_strings: '',
    diagnostico_fusibles: '',
    tendencias: '',
    recomendaciones: '',
    alertas: [],
  };
}

/* ─── Fallback estadistico (sin IA) ─── */
function getAnalisisFallback(params: ParametrosAnalisis): AnalisisIA {
  const { planta, mediciones, fallas, tipo } = params;

  const medsValidas = mediciones.filter((m) => cn(m, 'amperios') !== null);
  const amps = medsValidas.map((m) => cn(m, 'amperios') as number);
  const promedioGeneral = amps.length > 0
    ? (amps.reduce((s, a) => s + a, 0) / amps.length).toFixed(2)
    : 'N/A';
  const maxAmp = amps.length > 0 ? Math.max(...amps) : 0;
  const minAmp = amps.length > 0 ? Math.min(...amps) : 0;
  const stdDev = amps.length > 1
    ? Math.sqrt(amps.reduce((s, a) => s + (a - amps.reduce((x, y) => x + y, 0) / amps.length) ** 2, 0) / amps.length).toFixed(2)
    : 'N/A';

  const fallasPorString: Record<string, number> = {};
  fallas.forEach((f) => {
    const key = cs(f, 'string') || 'Sin string';
    fallasPorString[key] = (fallasPorString[key] || 0) + 1;
  });
  const stringsCronicos = Object.entries(fallasPorString)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  const anomalias = medsValidas.filter((m) => {
    const d = cs(m, 'diagnostico');
    if (!d) return false;
    const n = d.toUpperCase().replace(/Í/g, 'I');
    return n !== 'NORMAL';
  });

  const normales = medsValidas.length - anomalias.length;
  const saludPct = medsValidas.length > 0 ? ((normales / medsValidas.length) * 100).toFixed(1) : 'N/A';

  const alertas: string[] = [];
  if (fallas.length > 10) alertas.push(`Alto volumen de fallas: ${fallas.length} eventos en el periodo.`);
  if (anomalias.length > medsValidas.length * 0.3 && medsValidas.length > 0) alertas.push('Mas del 30% de las mediciones fuera del rango operativo normal.');
  stringsCronicos.forEach(([s, count]) => {
    if (count >= 3) alertas.push(`String ${s} con ${count} eventos recidivantes — requiere inspeccion prioritaria.`);
  });
  if (medsValidas.length === 0) alertas.push('No se registraron mediciones en el periodo seleccionado.');

  const nombre = cs(planta, 'nombre') || 'Planta';
  const capacidad = cs(planta, 'capacidad') || cs(planta, 'potencia') || '';
  const configElec = planta?.config_electrica;
  const nInversores = Array.isArray(configElec) ? configElec.length : 0;

  const porEquipo: Record<string, number[]> = {};
  medsValidas.forEach((m) => {
    const eq = cs(m, 'equipo') || 'Desconocido';
    if (!porEquipo[eq]) porEquipo[eq] = [];
    porEquipo[eq].push(cn(m, 'amperios') as number);
  });
  const eqPromedios = Object.entries(porEquipo).map(([eq, vals]) => ({
    equipo: eq,
    promedio: vals.reduce((s, v) => s + v, 0) / vals.length,
  })).sort((a, b) => a.promedio - b.promedio);
  const peorEquipo = eqPromedios[0];
  const mejorEquipo = eqPromedios[eqPromedios.length - 1];

  return {
    resumen_ejecutivo:
      `Informe de ${tipo === 'fusibles' ? 'fusibles operados' : 'campana de mediciones'} para la planta "${nombre}"${capacidad ? ` (${capacidad})` : ''}. ` +
      `Se analizaron ${mediciones.length} mediciones y ${fallas.length} registros de fallas en el periodo ${params.fechaDesde} a ${params.fechaHasta}. ` +
      `Corriente promedio: ${promedioGeneral} A (min: ${minAmp} A, max: ${maxAmp} A). ` +
      `Indice de salud: ${saludPct}%, con ${normales} strings normales y ${anomalias.length} anomalias.`,

    diagnostico_strings:
      `Se evaluaron ${medsValidas.length} mediciones en ${Object.keys(porEquipo).length} equipos. ` +
      (mejorEquipo ? `Mejor equipo: ${mejorEquipo.equipo} (${mejorEquipo.promedio.toFixed(2)} A). ` : '') +
      (peorEquipo ? `Peor equipo: ${peorEquipo.equipo} (${peorEquipo.promedio.toFixed(2)} A). ` : '') +
      `${anomalias.length > 0
        ? `Se detectaron ${anomalias.length} mediciones fuera de rango. Causas posibles: modulo defectuoso, conector MC4 danado, suciedad o sombra parcial.`
        : 'Todas las mediciones dentro del rango operativo normal.'
      }` +
      (tipo === 'campana' ? ' Continuar monitoreo periodico segun NTP 370/371.' : ''),

    diagnostico_fusibles:
      fallas.length > 0
        ? `Se registraron ${fallas.length} eventos afectando ${Object.keys(fallasPorString).length} strings. ` +
          (stringsCronicos.length > 0 ? `Mayor recurrencia: ${stringsCronicos.map(([s, n]) => `${s} (${n})`).join(', ')}. ` : '') +
          `${stringsCronicos.some(([, n]) => n >= 3)
            ? 'Strings con 3+ eventos requieren inspeccion fisica segun UIE 8.14.'
            : 'Sin patrones de recurrencia critica.'}`
        : 'Sin eventos de fusibles operados. Operacion estable.',

    tendencias:
      medsValidas.length >= 3
        ? `${medsValidas.length} mediciones permiten establecer tendencia referencial. ` +
          (mejorEquipo && peorEquipo && mejorEquipo.promedio > 0
            ? `Diferencia entre mejor y peor equipo: ${((mejorEquipo.promedio - peorEquipo.promedio) / mejorEquipo.promedio * 100).toFixed(1)}%.`
            : 'Comportamiento uniforme.')
        : 'Datos insuficientes para tendencias (minimo 3 mediciones). Completar campanas adicionales.',

    recomendaciones: [
      ...(anomalias.length > 0 ? [`[ALTA] Verificar ${anomalias.length} mediciones fuera de rango con termografia + curva I-V.`] : []),
      ...(stringsCronicos.length > 0 && stringsCronicos[0][1] >= 3 ? [`[ALTA] Inspeccionar string ${stringsCronicos[0][0]} (${stringsCronicos[0][1]} recidivancias). Revisar fusibles DC y conectores.`] : []),
      ...(fallas.length === 0 && anomalias.length === 0 ? ['[BAJA] Planta opera en parametros normales. Continuar mantenimiento preventivo.'] : []),
      'Realizar mediciones termograficas para complementar diagnostico electrico.',
      'Verificar fusibles DC en cajas de conexion (norma UIE 8.14).',
      'Revisar conexion a tierra segun NCh Elec 2020.',
      'Confirmar irradiancia superior a 600 W/m2 durante mediciones (NTP 370).',
    ].join('\n- '),

    alertas,
  };
}

/* ─── Resumen para vista previa ─── */
export function resumenParaVistaPrevia(analisis: AnalisisIA): {
  titulo: string;
  puntos: string[];
} {
  const puntos: string[] = [];
  if (analisis.alertas.length > 0) {
    analisis.alertas.slice(0, 3).forEach((a) => puntos.push(a));
  }
  const recs = analisis.recomendaciones.split('\n').filter(Boolean);
  recs.slice(0, 3).forEach((r) => {
    const limpio = r.replace(/^[-*]\s*/, '').trim();
    if (limpio.length > 0) puntos.push(limpio);
  });
  return {
    titulo: analisis.resumen_ejecutivo.substring(0, 200) + (analisis.resumen_ejecutivo.length > 200 ? '...' : ''),
    puntos: puntos.slice(0, 5),
  };
}