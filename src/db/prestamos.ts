import { and, count, desc, eq, isNull, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  EQUIPOS_PERMITIDOS,
  prestamos,
  users,
  type EquipoPermitido,
} from './schema.ts';

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

export async function getOrCreateUser(uid: string, email: string) {
  try {
    const result = await db
      .insert(users)
      .values({ uid, email })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Error al sincronizar el usuario en la base de datos.', {
      cause: error,
    });
  }
}

export async function listarPrestamos() {
  try {
    const [rows, pendingCountResult] = await Promise.all([
      db
        .select({
          id: prestamos.id,
          equipo: prestamos.equipo,
          estudianteNombre: prestamos.estudianteNombre,
          estudianteDocumento: prestamos.estudianteDocumento,
          fechaPrestamo: prestamos.fechaPrestamo,
          fechaDevolucion: prestamos.fechaDevolucion,
          estado: prestamos.estado,
        })
        .from(prestamos)
        .orderBy(
          sql`CASE WHEN ${prestamos.fechaDevolucion} IS NULL THEN 0 ELSE 1 END ASC`,
          desc(prestamos.fechaPrestamo),
          desc(prestamos.id),
        ),
      db
        .select({ total: count() })
        .from(prestamos)
        .where(isNull(prestamos.fechaDevolucion)),
    ]);

    return {
      prestamos: rows,
      pendientesCount: Number(pendingCountResult[0]?.total ?? 0),
    };
  } catch (error) {
    console.error('Failed to list prestamos:', error);
    throw new Error('No se pudo consultar la lista de préstamos.', {
      cause: error,
    });
  }
}

export async function crearPrestamo(input: {
  equipo: unknown;
  estudianteNombre: unknown;
  estudianteDocumento: unknown;
  registradoPorId: number;
}) {
  if (
    typeof input.equipo !== 'string' ||
    !(EQUIPOS_PERMITIDOS as readonly string[]).includes(input.equipo)
  ) {
    throw new ValidationError(
      'Selecciona un equipo válido: Portátil, Cargador, Proyector o Mouse.',
    );
  }

  if (typeof input.estudianteNombre !== 'string' || input.estudianteNombre.trim() === '') {
    throw new ValidationError(
      'El nombre completo del estudiante es obligatorio y no puede estar vacío.',
    );
  }

  if (
    typeof input.estudianteDocumento !== 'string' ||
    input.estudianteDocumento.trim() === ''
  ) {
    throw new ValidationError(
      'El número de documento del estudiante es obligatorio y no puede estar vacío.',
    );
  }

  const equipo = input.equipo as EquipoPermitido;
  const estudianteNombre = input.estudianteNombre.trim();
  const estudianteDocumento = input.estudianteDocumento.trim();

  try {
    const inserted = await db
      .insert(prestamos)
      .values({
        equipo,
        estudianteNombre,
        estudianteDocumento,
        estado: 'pendiente',
        fechaDevolucion: null,
        registradoPorId: input.registradoPorId,
      })
      .returning({
        id: prestamos.id,
        equipo: prestamos.equipo,
        estudianteNombre: prestamos.estudianteNombre,
        estudianteDocumento: prestamos.estudianteDocumento,
        fechaPrestamo: prestamos.fechaPrestamo,
        fechaDevolucion: prestamos.fechaDevolucion,
        estado: prestamos.estado,
      });

    return inserted[0];
  } catch (error) {
    console.error('Failed to insert prestamo:', error);
    throw new Error('No se pudo registrar el préstamo en la base de datos.', {
      cause: error,
    });
  }
}

export async function marcarPrestamoDevuelto(id: number) {
  try {
    const updated = await db
      .update(prestamos)
      .set({
        fechaDevolucion: sql`now()`,
        estado: 'devuelto',
      })
      .where(and(eq(prestamos.id, id), isNull(prestamos.fechaDevolucion)))
      .returning({
        id: prestamos.id,
        equipo: prestamos.equipo,
        estudianteNombre: prestamos.estudianteNombre,
        estudianteDocumento: prestamos.estudianteDocumento,
        fechaPrestamo: prestamos.fechaPrestamo,
        fechaDevolucion: prestamos.fechaDevolucion,
        estado: prestamos.estado,
      });

    if (updated.length > 0) {
      return updated[0];
    }

    const existing = await db
      .select({ id: prestamos.id, fechaDevolucion: prestamos.fechaDevolucion })
      .from(prestamos)
      .where(eq(prestamos.id, id))
      .limit(1);

    if (existing.length === 0) {
      throw new NotFoundError('El registro de préstamo no existe.');
    }

    throw new ConflictError('Este préstamo ya fue marcado como devuelto.');
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ConflictError) {
      throw error;
    }
    console.error('Failed to mark prestamo as returned:', error);
    throw new Error('No se pudo actualizar la devolución en la base de datos.', {
      cause: error,
    });
  }
}
