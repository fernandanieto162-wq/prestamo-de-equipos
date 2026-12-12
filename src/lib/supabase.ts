import { createClient } from '@supabase/supabase-js';
import {
  EQUIPOS_PERMITIDOS,
  type EquipoPermitido,
  type Prestamo,
  type PrestamosResponse,
} from '../types/prestamo.ts';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Faltan las variables VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el entorno.',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

interface SupabasePrestamoRow {
  id: string;
  equipo: EquipoPermitido;
  estudiante_nombre: string;
  estudiante_documento: string;
  fecha_prestamo: string;
  fecha_devolucion: string | null;
}

function mapRowToPrestamo(row: SupabasePrestamoRow): Prestamo {
  return {
    id: row.id,
    equipo: row.equipo,
    estudianteNombre: row.estudiante_nombre,
    estudianteDocumento: row.estudiante_documento,
    fechaPrestamo: row.fecha_prestamo,
    fechaDevolucion: row.fecha_devolucion,
    estado: row.fecha_devolucion === null ? 'pendiente' : 'devuelto',
  };
}

export async function listarPrestamos(): Promise<PrestamosResponse> {
  const [listResult, countResult] = await Promise.all([
    supabase
      .from('prestamos')
      .select(
        'id, equipo, estudiante_nombre, estudiante_documento, fecha_prestamo, fecha_devolucion',
      )
      .order('fecha_devolucion', { ascending: true, nullsFirst: true })
      .order('fecha_prestamo', { ascending: false }),
    supabase
      .from('prestamos')
      .select('id', { count: 'exact', head: true })
      .is('fecha_devolucion', null),
  ]);

  if (listResult.error) {
    throw new Error(
      `No se pudo consultar los préstamos: ${listResult.error.message}`,
    );
  }
  if (countResult.error) {
    throw new Error(
      `No se pudo calcular el total pendiente: ${countResult.error.message}`,
    );
  }

  const rows = (listResult.data ?? []) as SupabasePrestamoRow[];
  return {
    prestamos: rows.map(mapRowToPrestamo),
    pendientesCount: countResult.count ?? 0,
  };
}

export async function crearPrestamo(input: {
  equipo: EquipoPermitido;
  estudiante_nombre: string;
  estudiante_documento: string;
}): Promise<Prestamo> {
  if (!(EQUIPOS_PERMITIDOS as readonly string[]).includes(input.equipo)) {
    throw new Error(
      'Selecciona un equipo válido: Portátil, Cargador, Proyector o Mouse.',
    );
  }

  const nombre = input.estudiante_nombre.trim();
  const documento = input.estudiante_documento.trim();

  if (!nombre) {
    throw new Error(
      'El nombre completo del estudiante es obligatorio y no puede estar vacío.',
    );
  }
  if (!documento) {
    throw new Error(
      'El número de documento del estudiante es obligatorio y no puede estar vacío.',
    );
  }

  const { data, error } = await supabase
    .from('prestamos')
    .insert({
      equipo: input.equipo,
      estudiante_nombre: nombre,
      estudiante_documento: documento,
    })
    .select(
      'id, equipo, estudiante_nombre, estudiante_documento, fecha_prestamo, fecha_devolucion',
    )
    .single();

  if (error) {
    throw new Error(`No se pudo registrar el préstamo: ${error.message}`);
  }

  return mapRowToPrestamo(data as SupabasePrestamoRow);
}

export async function marcarPrestamoDevuelto(id: string): Promise<Prestamo> {
  const { data, error } = await supabase
    .from('prestamos')
    .update({
      fecha_devolucion: new Date().toISOString(),
    })
    .eq('id', id)
    .is('fecha_devolucion', null)
    .select(
      'id, equipo, estudiante_nombre, estudiante_documento, fecha_prestamo, fecha_devolucion',
    )
    .single();

  if (error) {
    throw new Error(
      `No se pudo marcar el préstamo como devuelto: ${error.message}`,
    );
  }

  return mapRowToPrestamo(data as SupabasePrestamoRow);
}
