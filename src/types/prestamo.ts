export const EQUIPOS_PERMITIDOS = [
  'Portátil',
  'Cargador',
  'Proyector',
  'Mouse',
] as const;

export type EquipoPermitido = (typeof EQUIPOS_PERMITIDOS)[number];

export type EstadoPrestamo = 'pendiente' | 'devuelto';

export interface Prestamo {
  id: string;
  equipo: EquipoPermitido;
  estudianteNombre: string;
  estudianteDocumento: string;
  fechaPrestamo: string;
  fechaDevolucion: string | null;
  estado: EstadoPrestamo;
}

export interface PrestamosResponse {
  prestamos: Prestamo[];
  pendientesCount: number;
}
