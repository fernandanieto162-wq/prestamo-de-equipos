import { relations, sql } from 'drizzle-orm';
import {
  check,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const EQUIPOS_PERMITIDOS = [
  'Portátil',
  'Cargador',
  'Proyector',
  'Mouse',
] as const;

export type EquipoPermitido = (typeof EQUIPOS_PERMITIDOS)[number];

export const ESTADOS_PRESTAMO = ['pendiente', 'devuelto'] as const;
export type EstadoPrestamo = (typeof ESTADOS_PRESTAMO)[number];

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const prestamos = pgTable(
  'prestamos',
  {
    id: serial('id').primaryKey(),
    equipo: text('equipo').notNull(),
    estudianteNombre: text('estudiante_nombre').notNull(),
    estudianteDocumento: text('estudiante_documento').notNull(),
    fechaPrestamo: timestamp('fecha_prestamo', { withTimezone: true })
      .defaultNow()
      .notNull(),
    fechaDevolucion: timestamp('fecha_devolucion', { withTimezone: true }),
    estado: text('estado').notNull().default('pendiente'),
    registradoPorId: integer('registrado_por_id').references(() => users.id),
  },
  (table) => [
    check(
      'prestamos_equipo_check',
      sql`${table.equipo} IN ('Portátil', 'Cargador', 'Proyector', 'Mouse')`,
    ),
    check(
      'prestamos_nombre_no_vacio',
      sql`trim(${table.estudianteNombre}) <> ''`,
    ),
    check(
      'prestamos_documento_no_vacio',
      sql`trim(${table.estudianteDocumento}) <> ''`,
    ),
    check(
      'prestamos_estado_check',
      sql`${table.estado} IN ('pendiente', 'devuelto')`,
    ),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  prestamos: many(prestamos),
}));

export const prestamosRelations = relations(prestamos, ({ one }) => ({
  registradoPor: one(users, {
    fields: [prestamos.registradoPorId],
    references: [users.id],
  }),
}));

export type UserRow = typeof users.$inferSelect;
export type PrestamoRow = typeof prestamos.$inferSelect;
