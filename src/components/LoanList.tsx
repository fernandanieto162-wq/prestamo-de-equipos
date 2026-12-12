import { useMemo, useState } from 'react';
import { Check, RefreshCw, Search } from 'lucide-react';
import type { Prestamo } from '../types/prestamo.ts';

interface LoanListProps {
  prestamos: Prestamo[];
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onMarkReturned: (id: string) => Promise<void>;
}

type FiltroEstado = 'todos' | 'pendiente' | 'devuelto';

const dateTimeFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'short',
  timeStyle: 'short',
});

function formatTimestamp(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return dateTimeFormatter.format(date);
}

export function LoanList({
  prestamos,
  loading,
  error,
  onRefresh,
  onMarkReturned,
}: LoanListProps) {
  const [filtro, setFiltro] = useState<FiltroEstado>('todos');
  const [busqueda, setBusqueda] = useState('');
  const [returningId, setReturningId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filteredPrestamos = useMemo(() => {
    const query = busqueda.trim().toLowerCase();
    return prestamos.filter((item) => {
      if (filtro !== 'todos' && item.estado !== filtro) {
        return false;
      }
      if (!query) return true;
      return (
        item.estudianteNombre.toLowerCase().includes(query) ||
        item.estudianteDocumento.toLowerCase().includes(query) ||
        item.equipo.toLowerCase().includes(query)
      );
    });
  }, [prestamos, filtro, busqueda]);

  const handleReturnClick = async (id: string) => {
    setActionError(null);
    setReturningId(id);
    try {
      await onMarkReturned(id);
    } catch (err: unknown) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'No se pudo marcar el préstamo como devuelto.',
      );
    } finally {
      setReturningId(null);
    }
  };

  return (
    <section
      aria-labelledby="lista-prestamos-titulo"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="p-5 sm:p-6 border-b border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="lista-prestamos-titulo"
              className="text-lg font-semibold text-slate-900 tracking-tight"
            >
              Historial de préstamos
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Los equipos pendientes por devolver aparecen siempre primero.
            </p>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 transition-colors duration-150 inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <RefreshCw
              className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Actualizar</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filtrar préstamos por estado"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start"
          >
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'pendiente', label: 'Pendientes' },
                { id: 'devuelto', label: 'Devueltos' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFiltro(tab.id)}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                  filtro === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar estudiante o documento..."
              aria-label="Buscar préstamos"
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/50 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
            />
          </div>
        </div>
      </div>

      {(error || actionError) && (
        <div
          role="alert"
          className="m-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error || actionError}
        </div>
      )}

      {loading && prestamos.length === 0 ? (
        <div className="p-5 sm:p-6 space-y-3" aria-busy="true">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-12 rounded-lg bg-slate-100 animate-pulse"
            />
          ))}
        </div>
      ) : filteredPrestamos.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-900">
            {prestamos.length === 0
              ? 'No hay préstamos registrados todavía.'
              : 'No se encontraron préstamos con el filtro actual.'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {prestamos.length === 0
              ? 'Usa el formulario para registrar la primera entrega de equipo en el laboratorio.'
              : 'Prueba cambiando el estado o limpiando el término de búsqueda.'}
          </p>
        </div>
      ) : (
        <>
          {/* Vista de escritorio: tabla densa y tabular */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-6 pr-3">Equipo</th>
                  <th className="py-3 px-3">Estudiante</th>
                  <th className="py-3 px-3">Documento</th>
                  <th className="py-3 px-3">Préstamo</th>
                  <th className="py-3 px-3">Devolución</th>
                  <th className="py-3 px-3">Estado</th>
                  <th className="py-3 pl-3 pr-6 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredPrestamos.map((item) => {
                  const isPending = item.estado === 'pendiente';
                  const isUpdating = returningId === item.id;
                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors duration-100 ${
                        isPending
                          ? 'bg-white hover:bg-slate-50/80'
                          : 'bg-slate-50/40 text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3.5 pl-6 pr-3 font-medium text-slate-900 whitespace-nowrap">
                        {item.equipo}
                      </td>
                      <td
                        className={`py-3.5 px-3 ${
                          isPending ? 'text-slate-900 font-medium' : 'text-slate-600'
                        }`}
                      >
                        {item.estudianteNombre}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {item.estudianteDocumento}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {formatTimestamp(item.fechaPrestamo)}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {isPending
                          ? 'En préstamo'
                          : formatTimestamp(item.fechaDevolucion)}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            isPending ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {isPending ? 'Pendiente' : 'Devuelto'}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        {isPending ? (
                          <button
                            type="button"
                            onClick={() => handleReturnClick(item.id)}
                            disabled={isUpdating}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-900 hover:bg-slate-900 hover:text-white hover:border-slate-900 disabled:opacity-50 transition-colors duration-150 inline-flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {isUpdating ? 'Guardando...' : 'Marcar como devuelto'}
                            </span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Completado
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Vista móvil: lista apilada legible con botones táctiles >= 44px */}
          <ul className="md:hidden divide-y divide-slate-200">
            {filteredPrestamos.map((item) => {
              const isPending = item.estado === 'pendiente';
              const isUpdating = returningId === item.id;
              return (
                <li
                  key={item.id}
                  className={`p-4 space-y-3 ${
                    isPending ? 'bg-white' : 'bg-slate-50/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-slate-900">
                        {item.equipo}
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-slate-800 truncate">
                        {item.estudianteNombre}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        isPending ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {isPending ? 'Pendiente' : 'Devuelto'}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">Documento:</span>
                      <span className="font-mono text-slate-800">
                        {item.estudianteDocumento}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>Préstamo:</span>
                      <span className="font-mono text-slate-800">
                        {formatTimestamp(item.fechaPrestamo)}
                      </span>
                      {!isPending && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Devolución:</span>
                          <span className="font-mono text-slate-800">
                            {formatTimestamp(item.fechaDevolucion)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {isPending && (
                    <button
                      type="button"
                      onClick={() => handleReturnClick(item.id)}
                      disabled={isUpdating}
                      className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-900 hover:bg-slate-900 hover:text-white hover:border-slate-900 disabled:opacity-50 transition-colors duration-150 inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                    >
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {isUpdating ? 'Guardando...' : 'Marcar como devuelto'}
                      </span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
