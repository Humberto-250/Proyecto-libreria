import { useEffect, useState } from 'react';
import { getBookById } from '../api/client';
import BookCover from './BookCover';

export default function BookDetailModal({ book, onClose, onOpenSeparate }) {
  const [detail, setDetail] = useState(book);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setDetail(book);
    setError('');
    if (!book?.id) return undefined;

    let cancelled = false;
    setIsLoading(true);
    getBookById(book.id)
      .then((freshBook) => {
        if (!cancelled && freshBook) {
          setDetail(freshBook);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'No fue posible actualizar la ficha del libro.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [book]);

  useEffect(() => {
    if (!book) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [book, onClose]);

  if (!book || !detail) return null;

  const disponibles = Number(detail.ejemplares_disponibles ?? 0);
  const totales = Number(detail.ejemplares_totales ?? 0);
  const hasStock = disponibles > 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl my-8 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/60">
              Ficha Técnica Completa
            </span>
            {isLoading && (
              <span className="text-xs text-slate-400">Sincronizando disponibilidad...</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha del libro"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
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

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-6">
            {/* Portada */}
            <div className="w-40 sm:w-48 mx-auto sm:mx-0 shrink-0">
              <BookCover
                portadaUrl={detail.portada_url}
                titulo={detail.titulo}
                className="w-full aspect-[2/3] rounded-xl shadow-md"
              />
            </div>

            {/* Datos bibliográficos completos */}
            <div className="flex-1 min-w-0 space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                    {detail.seccion}
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      hasStock
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {hasStock ? `${disponibles} disponible(s)` : 'Agotado temporalmente'}
                  </span>
                </div>
                <h2
                  id="book-detail-title"
                  className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug"
                >
                  {detail.titulo}
                </h2>
                <p className="text-sm sm:text-base font-medium text-slate-600 mt-1">
                  {detail.autor}
                </p>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-sm">
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
                  <dt className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    SKU
                  </dt>
                  <dd className="font-mono font-semibold text-slate-900 mt-0.5 break-all">
                    {detail.sku}
                  </dd>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
                  <dt className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Editorial
                  </dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">{detail.editorial}</dd>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
                  <dt className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Fecha de publicación
                  </dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">
                    {detail.fecha_publicacion}
                  </dd>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
                  <dt className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Número de páginas
                  </dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">
                    {detail.numero_paginas} páginas
                  </dd>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
                  <dt className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Sección
                  </dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">{detail.seccion}</dd>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/60">
                  <dt className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Inventario
                  </dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">
                    <span>Disponibles: {disponibles}</span>
                    <span className="text-slate-400 mx-1.5">/</span>
                    <span>Totales: {totales}</span>
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
            <p className="text-xs text-slate-500">
              {hasStock
                ? 'Ejemplar disponible para préstamo inmediato.'
                : 'No hay ejemplares disponibles para separar en este momento.'}
            </p>
            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Cerrar
              </button>
              <button
                type="button"
                disabled={!hasStock}
                onClick={() => hasStock && onOpenSeparate(detail)}
                className={`px-6 py-2.5 rounded-xl text-sm font-bold tracking-wide transition-all ${
                  hasStock
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                SEPARAR
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
