import { useEffect, useState } from 'react';
import { getLoanById, returnLoan } from '../api/client';
import BookCover from './BookCover';

export default function LoanDetailModal({ loan, onClose, onLoanReturned }) {
  const [detail, setDetail] = useState(loan);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setDetail(loan);
    setError('');
    setIsSubmitting(false);

    if (!loan?.id) return undefined;

    let cancelled = false;
    setIsLoading(true);
    getLoanById(loan.id)
      .then((freshLoan) => {
        if (!cancelled && freshLoan) {
          setDetail((prev) => ({ ...prev, ...freshLoan }));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'No fue posible consultar el detalle del préstamo.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loan]);

  useEffect(() => {
    if (!loan) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [loan, isSubmitting, onClose]);

  if (!loan || !detail) return null;

  const isReturned = detail.estado === 'DEVUELTO';

  const handleMarkReturned = async () => {
    if (isSubmitting || isReturned) return;
    setIsSubmitting(true);
    setError('');

    try {
      const updated = await returnLoan(detail.id);
      onLoanReturned(updated);
      onClose();
    } catch (err) {
      setError(err.message || 'No fue posible marcar el préstamo como devuelto.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loan-detail-title"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl my-8 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <h2 id="loan-detail-title" className="text-lg font-bold text-slate-900">
              Detalle del préstamo #{detail.id}
            </h2>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                isReturned
                  ? 'bg-slate-200 text-slate-700'
                  : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
              }`}
            >
              {detail.estado}
            </span>
            {isLoading && <span className="text-xs text-slate-400">Actualizando...</span>}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Cerrar detalle del préstamo"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 disabled:opacity-50 transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="w-5 h-5"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800"
            >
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
          )}

          {/* Resumen del libro separado */}
          <div className="flex items-center gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <BookCover
              portadaUrl={detail.libro_portada_url}
              titulo={detail.libro_titulo}
              compact
              className="w-14 h-20 rounded-lg shrink-0 shadow-sm"
            />
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Libro separado
              </p>
              <h3 className="text-base font-bold text-slate-900 leading-snug">
                {detail.libro_titulo}
              </h3>
              <p className="text-xs font-mono text-slate-600 mt-1">SKU: {detail.libro_sku}</p>
            </div>
          </div>

          {/* Datos completos del solicitante y fechas */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="sm:col-span-2 bg-slate-50 rounded-xl p-3 border border-slate-200/60">
              <dt className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Nombre del solicitante
              </dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{detail.nombre_solicitante}</dd>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
              <dt className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Matrícula
              </dt>
              <dd className="font-mono font-semibold text-slate-900 mt-0.5">{detail.matricula}</dd>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
              <dt className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Teléfono
              </dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{detail.telefono}</dd>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
              <dt className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Fecha de entrega
              </dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{detail.fecha_entrega}</dd>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
              <dt className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Fecha de devolución
              </dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{detail.fecha_devolucion}</dd>
            </div>

            {detail.fecha_devolucion_real && (
              <div className="sm:col-span-2 bg-slate-50 rounded-xl p-3 border border-slate-200/60">
                <dt className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                  Fecha de devolución real
                </dt>
                <dd className="font-semibold text-slate-900 mt-0.5">
                  {detail.fecha_devolucion_real}
                </dd>
              </div>
            )}
          </dl>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              Cerrar
            </button>
            {!isReturned && (
              <button
                type="button"
                onClick={handleMarkReturned}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                {isSubmitting ? 'Marcando devolución...' : 'Marcar como devuelto'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
