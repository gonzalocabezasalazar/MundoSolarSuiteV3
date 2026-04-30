import { NextRequest, NextResponse } from 'next/server';
import { mediciones as mockMediciones, fallas as mockFallas } from '@/lib/mock-data';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const plantaId = searchParams.get('plantaId') || '';
    // Aceptar ambos nombres de parametro
    const desde = searchParams.get('desde') || searchParams.get('fechaDesde') || '';
    const hasta = searchParams.get('hasta') || searchParams.get('fechaHasta') || '';
    const tecnico = searchParams.get('tecnico') || '';

    if (!plantaId) {
      return NextResponse.json(
        { error: 'El parametro plantaId es obligatorio' },
        { status: 400 }
      );
    }

    // -------------------------------------------------------------------------
    // Filtrar mockdata
    // -------------------------------------------------------------------------
    let meds = [...mockMediciones];
    let fallas = [...mockFallas];

    // Filtrar por planta
    meds = meds.filter((m: any) => m.planta_id === plantaId);
    fallas = fallas.filter((f: any) => f.planta_id === plantaId);

    // Filtrar por rango de fechas
    if (desde) {
      const d = desde.split('T')[0];
      meds = meds.filter((m: any) => {
        const fecha = String(m.fecha || '').split(' ')[0].split('T')[0];
        return fecha >= d;
      });
      fallas = fallas.filter((f: any) => {
        const fecha = String(f.fecha || '').split(' ')[0].split('T')[0];
        return fecha >= d;
      });
    }
    if (hasta) {
      const h = hasta.split('T')[0];
      meds = meds.filter((m: any) => {
        const fecha = String(m.fecha || '').split(' ')[0].split('T')[0];
        return fecha <= h;
      });
      fallas = fallas.filter((f: any) => {
        const fecha = String(f.fecha || '').split(' ')[0].split('T')[0];
        return fecha <= h;
      });
    }

    // Filtrar por tecnico
    if (tecnico) {
      meds = meds.filter((m: any) => m.tecnico_id === tecnico);
      fallas = fallas.filter((f: any) => f.tecnico_id === tecnico);
    }

    // -------------------------------------------------------------------------
    // Transformar al formato que espera report-generator / preview / PDF / Excel
    // -------------------------------------------------------------------------
    const mediciones = meds.map((m: any) => {
      // Extraer CB y string del campo "equipo" (ej: "Inv-1>CB-3")
      const equipo = String(m.equipo || '');
      const partesEquipo = equipo.split('>');
      const cb = partesEquipo.length > 1 ? partesEquipo[partesEquipo.length - 1] : equipo;

      // Extraer numero de inversor
      const inv = partesEquipo.length > 0 ? partesEquipo[0] : '';

      return {
        id: m.id,
        fecha: String(m.fecha || '').split(' ')[0], // limpiar timestamp si tiene
        planta_id: m.planta_id,
        planta_nombre: m.planta_nombre || '',
        tecnico_id: m.tecnico_id,
        cb: cb,
        inversor: inv,
        string: String(m.string_id || '').replace('Str-', 'Str-'),
        isc: m.amperios,
        voc: 0, // no disponible en mockdata actual
        amperios: m.amperios,
        irradiancia_wm2: m.irradiancia_wm2,
        potencia: m.amperios * 30 * 40, // estimacion rough: Isc * paneles * V_aprox
        restriccion_mw: m.restriccion_mw || 0,
      };
    });

    const fallasFormateadas = fallas.map((f: any) => {
      // Determinar estado segun la nota
      const nota = String(f.nota || '').toLowerCase();
      const esQuemado = nota.includes('quemado');
      const estado = esQuemado ? 'Porta Fusible quemado' : 'Operado';

      return {
        id: f.id,
        fecha: String(f.fecha || '').split(' ')[0],
        planta_id: f.planta_id,
        planta_nombre: f.planta_nombre || '',
        tecnico_id: f.tecnico_id,
        inversor: f.inversor || '',
        cb: f.caja || '',
        string: f.string || '',
        polaridad: f.polaridad || '',
        amperios: f.amperios,
        irradiancia_wm2: f.irradiancia_wm2,
        tipo: estado,
        descripcion: `${f.caja || ''} > ${f.string || ''} - ${f.polaridad || ''} (${f.amperios || 0}A)`,
        estado: esQuemado ? 'Abierta' : 'Resuelta',
        nota: f.nota || '',
      };
    });

    return NextResponse.json({
      mediciones: mediciones,
      fallas: fallasFormateadas,
      totalMediciones: mediciones.length,
      totalFallas: fallasFormateadas.length,
    });

  } catch (error) {
    console.error('[api/informes/data] Error:', error);
    return NextResponse.json(
      { mediciones: [], fallas: [], _error: (error as Error).message },
      { status: 500 }
    );
  }
}