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
          <h1 className="text-2xl font-bold text-slate-900">Libros Separados</h1>
          <p className="text-sm text-slate-600 mt-1">
            Préstamos activos. Haz clic en cualquier registro para consultar su ficha completa o
            registrar su devolución.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchSeparated}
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
            onClick={fetchSeparated}
            className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
          >
            Reintentar
          </button>
        </div>
      )}

      {isLoading && !error ? (
        <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {[1, 2, 3].map((row) => (
            <div key={row} className="p-5 animate-pulse flex items-center justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-3 bg-slate-200 rounded w-1/4" />
              </div>
              <div className="h-8 w-36 bg-slate-200 rounded-xl" />
            </div>
          ))}
        </div>
      ) : !error && loans.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-4 border border-slate-200">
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
          <h2 className="text-base font-bold text-slate-900">No hay libros separados</h2>
          <p className="text-sm text-slate-500 mt-1">
            Actualmente no existen préstamos activos registrados.
          </p>
        </div>
      ) : (
        !error && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="hidden sm:grid sm:grid-cols-12 gap-4 px-6 py-3.5 bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <div className="col-span-4">Título del libro</div>
              <div className="col-span-4">Nombre del solicitante</div>
              <div className="col-span-2">Teléfono</div>
              <div className="col-span-2 text-right">Acción</div>
            </div>

            <ul className="divide-y divide-slate-100">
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
                    className="px-6 py-4 hover:bg-indigo-50/40 transition-colors cursor-pointer grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center"
                  >
                    <div className="sm:col-span-4 min-w-0">
                      <span className="sm:hidden text-xs font-medium text-slate-400 block">
                        Título del libro
                      </span>
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {loan.libro_titulo}
                      </p>
                    </div>

                    <div className="sm:col-span-4 min-w-0">
                      <span className="sm:hidden text-xs font-medium text-slate-400 block">
                        Solicitante
                      </span>
                      <p className="text-sm font-medium text-slate-700 truncate">
                        {loan.nombre_solicitante}
                      </p>
                    </div>

                    <div className="sm:col-span-2 min-w-0">
                      <span className="sm:hidden text-xs font-medium text-slate-400 block">
                        Teléfono
                      </span>
                      <p className="text-sm font-mono text-slate-600 truncate">{loan.telefono}</p>
                    </div>

                    <div className="sm:col-span-2 flex items-center justify-end gap-2 pt-2 sm:pt-0">
                      <button
                        type="button"
                        disabled={returningId !== null}
                        onClick={(e) => handleQuickReturn(e, loan)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold border border-indigo-200/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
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
