import { useCallback, useEffect, useState } from 'react';
import { getLoans, returnLoan } from '../api/client';

export default function SeparatedView({
  refreshKey,
  onSelectLoan,
  onLoanReturned,
  onCountChange,
}) {
  const [loans, setLoans] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [returningId, setReturningId] = useState(null);
  const [error, setError] = useState('');

  const fetchSeparated = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getLoans();
      const list = Array.isArray(data) ? data : [];
      setLoans(list);
      if (onCountChange) onCountChange(list.length);
    } catch (err) {
      setError(err.message || 'No fue posible obtener la lista de libros separados.');
    } finally {
      setIsLoading(false);
    }
  }, [onCountChange]);

  useEffect(() => {
    fetchSeparated();
  }, [fetchSeparated, refreshKey]);

  const handleQuickReturn = async (e, loan) => {
    e.stopPropagation();
    if (returningId !== null) return;

    setReturningId(loan.id);
    setError('');
    try {
      const updated = await returnLoan(loan.id);
      onLoanReturned(updated);
    } catch (err) {
      setError(err.message || 'No fue posible marcar el préstamo como devuelto.');
    } finally {
      setReturningId(null);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-forest dark:text-cornsilk">
            Libros Separados
          </h1>
          <p className="text-sm text-olive dark:text-caramel/90 mt-1">
            Registro de préstamos activos. Selecciona cualquier fila para abrir su ficha completa o
            registrar su devolución.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchSeparated}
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
            onClick={fetchSeparated}
            className="px-4 py-1.5 rounded-xl bg-copper hover:bg-copper-dark text-cornsilk text-xs font-semibold transition-colors"
          >
            Reintentar
          </button>
        </div>
      )}

      {isLoading && !error ? (
        <div className="bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl border border-caramel/40 dark:border-olive/60 divide-y divide-caramel/25 dark:divide-olive/40 overflow-hidden">
          {[1, 2, 3].map((row) => (
            <div key={row} className="p-5 animate-pulse flex items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="h-4 bg-caramel/25 dark:bg-olive/40 rounded w-1/3" />
                <div className="h-3 bg-caramel/20 dark:bg-olive/30 rounded w-1/4" />
              </div>
              <div className="h-8 w-36 bg-caramel/25 dark:bg-olive/40 rounded-xl" />
            </div>
          ))}
        </div>
      ) : !error && loans.length === 0 ? (
        <div className="bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl border border-caramel/40 dark:border-olive/60 p-12 text-center shadow-editorial dark:shadow-editorial-dark">
          <div className="w-14 h-14 rounded-2xl bg-caramel/20 dark:bg-forest-deep text-olive dark:text-caramel flex items-center justify-center mx-auto mb-4 border border-caramel/45 dark:border-olive">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="w-7 h-7"
            >
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
            </svg>
          </div>
          <h2 className="font-serif text-xl font-bold text-forest dark:text-cornsilk">
            No hay libros separados
          </h2>
          <p className="text-sm text-olive dark:text-caramel/85 mt-1">
            Actualmente no existen préstamos activos registrados en la biblioteca.
          </p>
        </div>
      ) : (
        !error && (
          <div className="bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl border border-caramel/40 dark:border-olive/60 shadow-editorial dark:shadow-editorial-dark overflow-hidden">
            <div className="hidden sm:grid sm:grid-cols-12 gap-4 px-6 py-3.5 bg-cornsilk dark:bg-forest-deep border-b border-caramel/40 dark:border-olive/60 text-xs font-semibold uppercase tracking-wider text-olive dark:text-caramel">
              <div className="col-span-4">Título del libro</div>
              <div className="col-span-4">Nombre del solicitante</div>
              <div className="col-span-2">Teléfono</div>
              <div className="col-span-2 text-right">Acción</div>
            </div>

            <ul className="divide-y divide-caramel/25 dark:divide-olive/40">
              {loans.map((loan) => {
                const isReturningThis = returningId === loan.id;

                return (
                  <li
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
                    className="px-6 py-4 hover:bg-cornsilk/70 dark:hover:bg-forest/50 transition-colors cursor-pointer grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center"
                  >
                    <div className="sm:col-span-4 min-w-0">
                      <span className="sm:hidden text-xs font-medium text-olive dark:text-caramel block">
                        Título del libro
                      </span>
                      <p className="font-serif text-base font-bold text-forest dark:text-cornsilk truncate">
                        {loan.libro_titulo}
                      </p>
                    </div>

                    <div className="sm:col-span-4 min-w-0">
                      <span className="sm:hidden text-xs font-medium text-olive dark:text-caramel block">
                        Solicitante
                      </span>
                      <p className="text-sm font-medium text-forest/90 dark:text-cornsilk/90 truncate">
                        {loan.nombre_solicitante}
                      </p>
                    </div>

                    <div className="sm:col-span-2 min-w-0">
                      <span className="sm:hidden text-xs font-medium text-olive dark:text-caramel block">
                        Teléfono
                      </span>
                      <p className="text-sm font-mono text-olive dark:text-caramel truncate">
                        {loan.telefono}
                      </p>
                    </div>

                    <div className="sm:col-span-2 flex items-center justify-end gap-2 pt-2 sm:pt-0">
                      <button
                        type="button"
                        disabled={returningId !== null}
                        onClick={(e) => handleQuickReturn(e, loan)}
                        className="px-3.5 py-1.5 rounded-xl bg-copper hover:bg-copper-dark text-cornsilk text-xs font-semibold shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                      >
                        {isReturningThis ? 'Devolviendo...' : 'Marcar como devuelto'}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )
      )}
    </section>
  );
}
