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
      className="fixed inset-0 z-50 flex items-center justify-center bg-forest/70 dark:bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loan-detail-title"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl shadow-2xl border border-caramel/55 dark:border-olive/75 w-full max-w-xl my-8 overflow-hidden text-forest dark:text-cornsilk"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-caramel/40 dark:border-olive/55 bg-cornsilk dark:bg-forest-deep">
          <div className="flex items-center gap-2.5">
            <h2
              id="loan-detail-title"
              className="font-serif text-xl font-bold text-forest dark:text-cornsilk"
            >
              Ficha de préstamo #{detail.id}
            </h2>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                isReturned
                  ? 'bg-caramel/25 text-forest border-caramel/60 dark:bg-forest-elevated dark:text-caramel dark:border-olive'
                  : 'bg-olive text-cornsilk border-olive'
              }`}
            >
              {detail.estado}
            </span>
            {isLoading && (
              <span className="text-xs text-olive dark:text-caramel/85">Actualizando...</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Cerrar detalle del préstamo"
            className="p-2 rounded-lg text-olive dark:text-caramel hover:text-copper dark:hover:text-cornsilk hover:bg-caramel/20 dark:hover:bg-forest-elevated disabled:opacity-50 transition-colors"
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
              className="flex items-start gap-3 rounded-xl bg-copper/15 dark:bg-copper/25 border border-copper dark:border-caramel px-4 py-3 text-sm text-forest dark:text-cornsilk"
            >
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
          )}

          {/* Resumen del libro separado */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-cornsilk/80 dark:bg-forest-deep/85 border border-caramel/40 dark:border-olive/55">
            <BookCover
              portadaUrl={detail.libro_portada_url}
              titulo={detail.libro_titulo}
              compact
              className="w-14 h-20 rounded-lg shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-olive dark:text-caramel uppercase tracking-wider">
                Ejemplar prestado
              </p>
              <h3 className="font-serif text-lg font-bold text-forest dark:text-cornsilk leading-snug">
                {detail.libro_titulo}
              </h3>
              <p className="text-xs font-mono text-olive dark:text-caramel/90 mt-1">
                SKU: {detail.libro_sku}
              </p>
            </div>
          </div>

          {/* Datos completos del solicitante y fechas */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="sm:col-span-2 bg-cornsilk/80 dark:bg-forest-deep/85 rounded-xl p-3 border border-caramel/40 dark:border-olive/55">
              <dt className="text-xs font-semibold text-olive dark:text-caramel uppercase tracking-wider">
                Nombre del solicitante
              </dt>
              <dd className="font-semibold text-forest dark:text-cornsilk mt-0.5">
                {detail.nombre_solicitante}
              </dd>
            </div>

            <div className="bg-cornsilk/80 dark:bg-forest-deep/85 rounded-xl p-3 border border-caramel/40 dark:border-olive/55">
              <dt className="text-xs font-semibold text-olive dark:text-caramel uppercase tracking-wider">
                Matrícula
              </dt>
              <dd className="font-mono font-semibold text-forest dark:text-cornsilk mt-0.5">
                {detail.matricula}
              </dd>
            </div>

            <div className="bg-cornsilk/80 dark:bg-forest-deep/85 rounded-xl p-3 border border-caramel/40 dark:border-olive/55">
              <dt className="text-xs font-semibold text-olive dark:text-caramel uppercase tracking-wider">
                Teléfono
              </dt>
              <dd className="font-semibold text-forest dark:text-cornsilk mt-0.5">
                {detail.telefono}
              </dd>
            </div>

            <div className="bg-cornsilk/80 dark:bg-forest-deep/85 rounded-xl p-3 border border-caramel/40 dark:border-olive/55">
              <dt className="text-xs font-semibold text-olive dark:text-caramel uppercase tracking-wider">
                Fecha de entrega
              </dt>
              <dd className="font-semibold text-forest dark:text-cornsilk mt-0.5">
                {detail.fecha_entrega}
              </dd>
            </div>

            <div className="bg-cornsilk/80 dark:bg-forest-deep/85 rounded-xl p-3 border border-caramel/40 dark:border-olive/55">
              <dt className="text-xs font-semibold text-olive dark:text-caramel uppercase tracking-wider">
                Fecha de devolución
              </dt>
              <dd className="font-semibold text-copper dark:text-caramel mt-0.5">
                {detail.fecha_devolucion}
              </dd>
            </div>

            {detail.fecha_devolucion_real && (
              <div className="sm:col-span-2 bg-cornsilk/80 dark:bg-forest-deep/85 rounded-xl p-3 border border-caramel/40 dark:border-olive/55">
                <dt className="text-xs font-semibold text-olive dark:text-caramel uppercase tracking-wider">
                  Fecha de devolución real
                </dt>
                <dd className="font-semibold text-forest dark:text-cornsilk mt-0.5">
                  {detail.fecha_devolucion_real}
                </dd>
              </div>
            )}
          </dl>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-caramel/35 dark:border-olive/50">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-olive/45 dark:border-olive text-sm font-semibold text-forest dark:text-cornsilk hover:bg-cornsilk dark:hover:bg-forest-deep disabled:opacity-50 transition-colors"
            >
              Cerrar
            </button>
            {!isReturned && (
              <button
                type="button"
                onClick={handleMarkReturned}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-copper hover:bg-copper-dark text-cornsilk text-sm font-semibold shadow-sm disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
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
