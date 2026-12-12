import { useState, type FormEvent } from 'react';
import { Laptop, BatteryCharging, Projector, Mouse, Plus } from 'lucide-react';
import {
  EQUIPOS_PERMITIDOS,
  type EquipoPermitido,
} from '../types/prestamo.ts';

interface LoanFormProps {
  onCreate: (payload: {
    equipo: EquipoPermitido;
    estudiante_nombre: string;
    estudiante_documento: string;
  }) => Promise<void>;
}

const EQUIPO_ICONS: Record<EquipoPermitido, typeof Laptop> = {
  Portátil: Laptop,
  Cargador: BatteryCharging,
  Proyector: Projector,
  Mouse: Mouse,
};

export function LoanForm({ onCreate }: LoanFormProps) {
  const [equipo, setEquipo] = useState<EquipoPermitido>('Portátil');
  const [estudianteNombre, setEstudianteNombre] = useState('');
  const [estudianteDocumento, setEstudianteDocumento] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    if (estudianteNombre.trim() === '') {
      setFormError(
        'El nombre completo del estudiante es obligatorio y no puede estar vacío.',
      );
      return;
    }

    if (estudianteDocumento.trim() === '') {
      setFormError(
        'El número de documento del estudiante es obligatorio y no puede estar vacío.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        equipo,
        estudiante_nombre: estudianteNombre.trim(),
        estudiante_documento: estudianteDocumento.trim(),
      });
      setEstudianteNombre('');
      setEstudianteDocumento('');
      setSuccessMessage(`Préstamo de ${equipo} registrado correctamente.`);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo registrar el préstamo.';
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="registrar-prestamo-titulo"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
    >
      <div className="mb-5">
        <h2
          id="registrar-prestamo-titulo"
          className="text-lg font-semibold text-slate-900 tracking-tight"
        >
          Registrar préstamo
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Selecciona el equipo e ingresa los datos del estudiante. La fecha y
          hora se asignan automáticamente.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <span
            id="equipo-label"
            className="block text-sm font-medium text-slate-800 mb-2"
          >
            Equipo
          </span>
          <div
            role="radiogroup"
            aria-labelledby="equipo-label"
            className="grid grid-cols-2 gap-2"
          >
            {EQUIPOS_PERMITIDOS.map((item) => {
              const Icon = EQUIPO_ICONS[item];
              const isSelected = equipo === item;
              return (
                <button
                  key={item}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => {
                    setEquipo(item);
                    setFormError(null);
                  }}
                  className={`min-h-[44px] px-3 py-2.5 rounded-lg border text-sm font-medium flex items-center gap-2.5 transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50/70 text-blue-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-blue-700' : 'text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="estudiante_nombre"
            className="block text-sm font-medium text-slate-800 mb-1.5"
          >
            Nombre completo del estudiante
          </label>
          <input
            id="estudiante_nombre"
            name="estudiante_nombre"
            type="text"
            value={estudianteNombre}
            onChange={(e) => {
              setEstudianteNombre(e.target.value);
              if (formError) setFormError(null);
              if (successMessage) setSuccessMessage(null);
            }}
            placeholder="Ej. Laura Camila Gómez"
            autoComplete="name"
            required
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
          />
        </div>

        <div>
          <label
            htmlFor="estudiante_documento"
            className="block text-sm font-medium text-slate-800 mb-1.5"
          >
            Número de documento
          </label>
          <input
            id="estudiante_documento"
            name="estudiante_documento"
            type="text"
            value={estudianteDocumento}
            onChange={(e) => {
              setEstudianteDocumento(e.target.value);
              if (formError) setFormError(null);
              if (successMessage) setSuccessMessage(null);
            }}
            placeholder="Ej. 1020458912"
            autoComplete="off"
            required
            className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
          />
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
          >
            {formError}
          </div>
        )}

        {successMessage && !formError && (
          <div
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800"
          >
            {successMessage}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-medium hover:bg-blue-800 active:bg-blue-900 disabled:opacity-60 disabled:cursor-not-allowed transition-colors duration-150 flex items-center justify-center gap-2 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{submitting ? 'Registrando...' : 'Registrar préstamo'}</span>
        </button>
      </form>
    </section>
  );
}
