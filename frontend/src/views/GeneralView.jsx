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
      badgeClass: 'bg-copper text-cornsilk border-copper',
      borderClass: 'border-l-4 border-l-copper',
    };
  }
  if (diasRestantes === 0) {
    return {
      label: 'Vence hoy',
      detail: 'Entrega programada hoy',
      badgeClass: 'bg-caramel text-forest border-caramel',
      borderClass: 'border-l-4 border-l-caramel',
    };
  }
  return {
    label: 'Próximo a vencer',
    detail: diasRestantes === 1 ? 'En 1 día' : `En ${diasRestantes} días`,
    badgeClass:
      'bg-olive/15 text-olive border-olive/50 dark:bg-olive dark:text-cornsilk dark:border-olive',
    borderClass: 'border-l-4 border-l-olive',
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
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-forest dark:text-cornsilk">
            Panel General de Alertas
          </h1>
          <p className="text-sm text-olive dark:text-caramel/90 mt-1">
            Seguimiento de préstamos activos vencidos o que vencen en los próximos 2 días.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchUpcoming}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-caramel/55 dark:border-olive bg-cornsilk-paper dark:bg-forest-elevated hover:border-copper dark:hover:border-caramel text-xs font-semibold text-forest dark:text-cornsilk shadow-sm disabled:opacity-50 transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={`w-4 h-4 text-copper dark:text-caramel ${isLoading ? 'animate-spin' : ''}`}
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
          <div className="bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl border border-copper/45 p-4 shadow-editorial dark:shadow-editorial-dark">
            <p className="text-xs font-semibold uppercase tracking-wider text-copper dark:text-caramel">
              Vencidos
            </p>
            <p className="font-serif text-3xl font-bold text-forest dark:text-cornsilk mt-1">
              {overdueCount}
            </p>
          </div>
          <div className="bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl border border-caramel/70 p-4 shadow-editorial dark:shadow-editorial-dark">
            <p className="text-xs font-semibold uppercase tracking-wider text-copper dark:text-caramel">
              Vencen hoy
            </p>
            <p className="font-serif text-3xl font-bold text-forest dark:text-cornsilk mt-1">
              {dueTodayCount}
            </p>
          </div>
          <div className="bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl border border-olive/50 p-4 shadow-editorial dark:shadow-editorial-dark">
            <p className="text-xs font-semibold uppercase tracking-wider text-olive dark:text-caramel">
              Próximos (1 – 2 días)
            </p>
            <p className="font-serif text-3xl font-bold text-forest dark:text-cornsilk mt-1">
              {upcomingSoonCount}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-copper/15 dark:bg-copper/25 border border-copper dark:border-caramel p-4 text-sm text-forest dark:text-cornsilk"
        >
          <div className="flex items-start gap-3">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="w-5 h-5 text-copper dark:text-caramel shrink-0 mt-0.5"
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
            className="px-4 py-1.5 rounded-xl bg-copper hover:bg-copper-dark text-cornsilk text-xs font-semibold transition-colors"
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
              className="h-32 rounded-2xl bg-cornsilk-paper dark:bg-forest-elevated border border-caramel/40 dark:border-olive/60 p-4 animate-pulse flex gap-4"
            >
              <div className="w-16 h-24 rounded-lg bg-caramel/25 dark:bg-olive/40 shrink-0" />
              <div className="flex-1 space-y-2.5 py-1">
                <div className="h-4 bg-caramel/25 dark:bg-olive/40 rounded w-1/3" />
                <div className="h-5 bg-caramel/25 dark:bg-olive/40 rounded w-3/4" />
                <div className="h-3 bg-caramel/20 dark:bg-olive/30 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : !error && loans.length === 0 ? (
        <div className="bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl border border-caramel/40 dark:border-olive/60 p-12 text-center shadow-editorial dark:shadow-editorial-dark">
          <div className="w-14 h-14 rounded-2xl bg-olive/15 dark:bg-olive/40 text-olive dark:text-cornsilk flex items-center justify-center mx-auto mb-4 border border-olive/40 dark:border-olive">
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
          <h2 className="font-serif text-xl font-bold text-forest dark:text-cornsilk">
            Lecturas al día
          </h2>
          <p className="text-sm text-olive dark:text-caramel/85 mt-1">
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
                  className={`bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl border border-caramel/40 dark:border-olive/60 ${badge.borderClass} p-4 shadow-editorial dark:shadow-editorial-dark hover:border-copper/70 dark:hover:border-caramel/70 transition-all cursor-pointer flex items-start gap-4`}
                >
                  <BookCover
                    portadaUrl={loan.libro_portada_url}
                    titulo={loan.libro_titulo}
                    compact
                    className="w-16 h-24 rounded-lg shrink-0"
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
                      <span className="text-xs font-mono text-olive dark:text-caramel/80">
                        #{loan.id}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-serif text-lg font-bold text-forest dark:text-cornsilk truncate">
                        {loan.libro_titulo}
                      </h3>
                      <p className="text-xs font-mono text-olive dark:text-caramel/85">
                        {loan.libro_sku}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-caramel/25 dark:border-olive/40 flex flex-wrap items-center justify-between gap-2 text-xs text-olive dark:text-cornsilk/85">
                      <div>
                        <span className="font-semibold text-forest dark:text-cornsilk">
                          {loan.nombre_solicitante}
                        </span>
                        <span className="text-caramel mx-1.5">·</span>
                        <span>Tel. {loan.telefono}</span>
                      </div>
                      <span className="font-medium text-copper dark:text-caramel">
                        Vence: <strong className="font-bold">{loan.fecha_devolucion}</strong>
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
