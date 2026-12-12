import { useCallback, useEffect, useState } from 'react';
import { LoanForm } from './components/LoanForm.tsx';
import { LoanList } from './components/LoanList.tsx';
import {
  crearPrestamo,
  listarPrestamos,
  marcarPrestamoDevuelto,
} from './lib/supabase.ts';
import type { EquipoPermitido, Prestamo } from './types/prestamo.ts';

export default function App() {
  const [prestamos, setPrestamos] = useState<Prestamo[]>([]);
  const [pendientesCount, setPendientesCount] = useState(0);
  const [loadingLoans, setLoadingLoans] = useState(true);
  const [loansError, setLoansError] = useState<string | null>(null);

  const fetchPrestamos = useCallback(async () => {
    setLoadingLoans(true);
    setLoansError(null);
    try {
      const data = await listarPrestamos();
      setPrestamos(data.prestamos);
      setPendientesCount(data.pendientesCount);
    } catch (err: unknown) {
      setLoansError(
        err instanceof Error
          ? err.message
          : 'Error al consultar los préstamos en Supabase.',
      );
    } finally {
      setLoadingLoans(false);
    }
  }, []);

  useEffect(() => {
    void fetchPrestamos();
  }, [fetchPrestamos]);

  const handleCreateLoan = async (payload: {
    equipo: EquipoPermitido;
    estudiante_nombre: string;
    estudiante_documento: string;
  }) => {
    await crearPrestamo(payload);
    await fetchPrestamos();
  };

  const handleMarkReturned = async (id: string) => {
    await marcarPrestamoDevuelto(id);
    await fetchPrestamos();
  };

  const devueltosCount = Math.max(0, prestamos.length - pendientesCount);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Laboratorio de Sistemas
          </span>

          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
            Cuaderno de Préstamos
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="space-y-6">
          <section
            aria-label="Resumen de préstamos activos"
            className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight text-balance">
                Control de préstamos de equipos
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Portátil, Cargador, Proyector y Mouse</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{devueltosCount} devueltos</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  {prestamos.length} registros totales
                </span>
              </div>
            </div>

            <div className="sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-200 shrink-0">
              <p className="text-xs font-medium text-slate-500">
                Equipos actualmente prestados
              </p>
              <p
                data-testid="contador-pendientes"
                className="mt-0.5 font-mono text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight"
              >
                {pendientesCount}
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4">
              <LoanForm onCreate={handleCreateLoan} />
            </div>
            <div className="lg:col-span-8">
              <LoanList
                prestamos={prestamos}
                loading={loadingLoans}
                error={loansError}
                onRefresh={() => void fetchPrestamos()}
                onMarkReturned={handleMarkReturned}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
