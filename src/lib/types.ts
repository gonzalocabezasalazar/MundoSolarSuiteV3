// ── Types Mundo Solar Suite ──

export interface Planta {
  id: string;
  nombre: string;
  ubicacion: string;
  potencia_mw: number;
  tecnologia: string;
  direccion: string;
  estado: string;
  fecha_registro: string;
  observaciones: string;
  // Config tecnica
  modulo: string;
  pmax_w: number;
  isc_stc_a: number;
  impp_stc_a: number;
  panels_por_string: number;
  umbral_alerta_pct: number;
  umbral_critico_pct: number;
  capacidad: string;
  num_inversores: number;
  // Config electrica (estructura de inversores, cajas, strings)
  config_electrica: InversorConfig[];
}

export interface InversorConfig {
  numero: number;
  cajas: CajaConfig[];
}

export interface CajaConfig {
  nombre: string;       // ej: "CB-1"
  num_strings: number;  // ej: 12
}

export interface PlantaConfig {
  planta_id: string;
  planta_nombre: string;
  modulo: string;
  pmax_w: number;
  isc_stc_a: number;
  impp_stc_a: number;
  panels_por_string: number;
  umbral_alerta_pct: number;
  umbral_critico_pct: number;
  capacidad: string;
  num_inversores: number;
}

export interface Tecnico {
  id: string;
  nombre: string;
  rut: string;
  email: string;
  telefono: string;
  especialidad: string;
  activo: string;
}

export interface Asignacion {
  id: string;
  planta_id: string;
  planta_nombre: string;
  tecnico_id: string;
  tecnico_nombre: string;
  rol: string;
}

export interface Falla {
  id: string;
  fecha: string;
  planta_id: string;
  planta_nombre: string;
  tecnico_id: string;
  inversor: string;
  caja: string;
  string: string;
  polaridad: string;
  amperios: number;
  irradiancia_wm2: number;
  nota: string;
  // Estado y tipo (opcionales para compatibilidad con datos existentes)
  resuelta?: boolean;
  tipo?: string;
}

export interface Medicion {
  id: string;
  fecha: string;
  planta_id: string;
  planta_nombre: string;
  tecnico_id: string;
  equipo: string;
  string_id: string;
  amperios: number;
  irradiancia_wm2: number;
  restriccion_mw: number | null;
  // Ubicacion del string (opcionales, se extraen de string_id si no existen)
  inversor?: string;
  caja?: string;
  string_numero?: number;
}

export interface Usuario {
  id: string;
  email: string;
  nombre: string;
  rol: 'admin' | 'tecnico' | 'lector' | 'cliente';
  activo: string;
}

export interface KPIs {
  plantas_activas: number;
  fallas_periodo: number;
  fallas_mes: number;
  mediciones: number;
  tecnicos: number;
}

export interface PlantaKPIs {
  salud: number;
  normales: number;
  alertas: number;
  criticos: number;
  fallas: number;
  delta_salud: number;
  i_promedio: number;
}

export type UserRole = 'admin' | 'tecnico' | 'lector' | 'cliente';

// Diagnostico de mediciones
export type DiagnosticoString = 'NORMAL' | 'ALERTA' | 'CRITICO' | 'OC (0A)' | 'SOBRE-CORRIENTE';

// Clasificacion de fallas por Isc
export type ClasificacionFalla = 
  | 'Operativo (+/-5%)' 
  | 'Alerta (-5% a -15%)' 
  | 'Critico (-15% a -30%)' 
  | 'Fallo grave (<-30%)' 
  | 'OC (0A)' 
  | 'Sobrecarga (>+15%)';

// Resultado del analisis por string
export interface ResultadoDiagnostico {
  string_id: string;
  cbox_id: string;
  inversor_id: string;
  isc_medido: number | null;
  isc_referencia: number;
  desviacion_pct: number;
  clasificacion: ClasificacionFalla;
  timestamp: string;
  display_name: string;
}