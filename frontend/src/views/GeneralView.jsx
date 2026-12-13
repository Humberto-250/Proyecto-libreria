import { useCallback, useEffect, useState } from 'react';
import { getLocalTodayISO, getUpcomingLoans } from '../api/client';
import BookCover from '../components/BookCover';

function computeRemainingDays(fechaDevolucion, diasRestantesApi) {
  if (typeof diasRestantesApi === 'number' && !Number.isNaN(diasRestantesApi)) {
    return diasRestantesApi;
  }
  if (!fechaDevolucion) return 0;
  const today = new Date(`${getLocalTodayISO()}T00:00:00`);
  const due = new Date(`${fechaDevolucion}T00:00:00`);
  return Math.round((due - today) / 86400000);
}

function getUrgencyBadge(diasRestantes) {
  if (diasRestantes < 0) {
    const absDays = Math.abs(diasRestantes);
    return {
      label: 'Vencido',
      detail: `Hace ${absDays} ${absDays === 1 ? 'día' : 'días'}`,
      badgeClass: 'bg-red-100 text-red-800 border-red-200',
      borderClass: 'border-l-4 border-l-red-500',
    };
  }
  if (diasRestantes === 0) {
    return {
      label: 'Vence hoy',
      detail: 'Entrega programada hoy',
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
      borderClass: 'border-l-4 border-l-amber-500',
    };
  }
  return {
    label: 'Próximo a vencer',
    detail: diasRestantes === 1 ? 'En 1 día' : `En ${diasRestantes} días`,
    badgeClass: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    borderClass: 'border-l-4 border-l-yellow-400',
  };
}

export default function GeneralView({ refreshKey, onSelectLoan, onCountChange }) {
  const [loans, setLoans] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchUpcoming = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getUpcomingLoans();
      const list = Array.isArray(data) ? data : [];
      setLoans(list);
      if (onCountChange) onCountChange(list.length);
    } catch (err) {
      setError(err.message || 'Error al obtener los préstamos próximos a vencer.');
    } finally {
      setIsLoading(false);
    }
  }, [onCountChange]);

  useEffect(() => {
    fetchUpcoming();
  }, [fetchUpcoming, refreshKey]);

  const overdueCount = loans.filter(
    (l) => computeRemainingDays(l.fecha_devolucion, l.dias_restantes) < 0
  ).length;
  const dueTodayCount = loans.filter(
    (l) => computeRemainingDays(l.fecha_devolucion, l.dias_restantes) === 0
  ).length;
  const upcomingSoonCount = loans.filter(
    (l) => computeRemainingDays(l.fecha_devolucion, l.dias_restantes) > 0
  ).length;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Panel General de Alertas</h1>
          <p className="text-sm text-slate-600 mt-1">
            Seguimiento de préstamos activos vencidos o que vencen en los próximos 2 días.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchUpcoming}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-sm disabled:opacity-50 transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
          >
            <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
          </svg>
          <span>Actualizar</span>
        </button>
      </div>

      {/* Resumen rápido */}
      {!error && !isLoading && loans.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-red-200/80 p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-red-600">Vencidos</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{overdueCount}</p>
          </div>
          <div className="bg-white rounded-2xl border border-amber-200/80 p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">
              Vencen hoy
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{dueTodayCount}</p>
          </div>
          <div className="bg-white rounded-2xl border border-yellow-200/80 p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-yellow-700">
              Próximos (1 – 2 días)
            </p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{upcomingSoonCount}</p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-800"
        >
          <div className="flex items-start gap-3">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={fetchUpcoming}
            className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
          >
            Reintentar
          </button>
        </div>
      )}

      {isLoading && !error ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-32 rounded-2xl bg-white border border-slate-200 p-4 animate-pulse flex gap-4"
            >
              <div className="w-16 h-24 rounded-lg bg-slate-200 shrink-0" />
              <div className="flex-1 space-y-2.5 py-1">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-5 bg-slate-200 rounded w-3/4" />
                <div className="h-3 bg-slate-200 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : !error && loans.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4 border border-emerald-200/70">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-7 h-7"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <h2 className="text-base font-bold text-slate-900">Todo al día</h2>
          <p className="text-sm text-slate-500 mt-1">
            No hay préstamos vencidos ni por vencer en los próximos 2 días
          </p>
        </div>
      ) : (
        !error && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {loans.map((loan) => {
              const diasRestantes = computeRemainingDays(
                loan.fecha_devolucion,
                loan.dias_restantes
              );
              const badge = getUrgencyBadge(diasRestantes);

              return (
                <article
                  key={loan.id}
                  onClick={() => onSelectLoan(loan)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectLoan(loan);
                    }
                  }}
                  className={`bg-white rounded-2xl border border-slate-200 ${badge.borderClass} p-4 shadow-sm hover:shadow-md hover:border-slate-300 transition-all cursor-pointer flex items-start gap-4`}
                >
                  <BookCover
                    portadaUrl={loan.libro_portada_url}
                    titulo={loan.libro_titulo}
                    compact
                    className="w-16 h-24 rounded-xl shrink-0 shadow-sm"
                  />

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${badge.badgeClass}`}
                      >
                        <span>{badge.label}</span>
                        <span>·</span>
                        <span>{badge.detail}</span>
                      </span>
                      <span className="text-xs font-mono text-slate-400">#{loan.id}</span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-slate-900 truncate">
                        {loan.libro_titulo}
                      </h3>
                      <p className="text-xs font-mono text-slate-500">{loan.libro_sku}</p>
                    </div>

                    <div className="pt-1 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                      <div>
                        <span className="font-semibold text-slate-800">
                          {loan.nombre_solicitante}
                        </span>
                        <span className="text-slate-400 mx-1.5">·</span>
                        <span>Tel. {loan.telefono}</span>
                      </div>
                      <span className="font-medium text-slate-700">
                        Vence: <strong className="font-semibold">{loan.fecha_devolucion}</strong>
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )
      )}
    </section>
  );
}
