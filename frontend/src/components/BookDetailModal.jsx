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
      className="fixed inset-0 z-40 flex items-center justify-center bg-forest/70 dark:bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-detail-title"
      onClick={onClose}
    >
      <div
        className="bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl shadow-2xl border border-caramel/55 dark:border-olive/75 w-full max-w-2xl my-8 overflow-hidden text-forest dark:text-cornsilk"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-caramel/40 dark:border-olive/55 bg-cornsilk dark:bg-forest-deep">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold bg-caramel/25 dark:bg-olive/55 text-forest dark:text-cornsilk border border-caramel/50 dark:border-olive">
              Ficha Bibliográfica Completa
            </span>
            {isLoading && (
              <span className="text-xs text-olive dark:text-caramel/85">
                Sincronizando disponibilidad...
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ficha del libro"
            className="p-2 rounded-lg text-olive dark:text-caramel hover:text-copper dark:hover:text-cornsilk hover:bg-caramel/20 dark:hover:bg-forest-elevated transition-colors"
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
              className="rounded-xl bg-copper/15 dark:bg-copper/25 border border-copper dark:border-caramel px-4 py-3 text-sm text-forest dark:text-cornsilk"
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
                className="w-full aspect-[2/3] rounded-xl"
              />
            </div>

            {/* Datos bibliográficos completos */}
            <div className="flex-1 min-w-0 space-y-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-caramel/25 dark:bg-olive/55 text-forest dark:text-cornsilk border border-caramel/50 dark:border-olive">
                    {detail.seccion}
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                      hasStock
                        ? 'bg-olive text-cornsilk border-olive'
                        : 'bg-copper/15 text-copper border-copper/55 dark:bg-copper/30 dark:text-caramel dark:border-copper'
                    }`}
                  >
                    {hasStock
                      ? `${disponibles} de ${totales} disponibles`
                      : `Agotado · 0 de ${totales} disponibles`}
                  </span>
                </div>
                <h2
                  id="book-detail-title"
                  className="font-serif text-2xl sm:text-3xl font-bold text-forest dark:text-cornsilk leading-snug"
                >
                  {detail.titulo}
                </h2>
                <p className="text-sm sm:text-base font-medium text-olive dark:text-caramel mt-1">
                  por <span className="font-semibold">{detail.autor}</span>
                </p>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-caramel/30 dark:border-olive/45 text-sm">
                <div className="bg-cornsilk/80 dark:bg-forest-deep/85 rounded-xl p-3 border border-caramel/40 dark:border-olive/55">
                  <dt className="text-xs font-semibold text-olive dark:text-caramel uppercase tracking-wider">
                    SKU
                  </dt>
                  <dd className="font-mono font-semibold text-forest dark:text-cornsilk mt-0.5 break-all">
                    {detail.sku}
                  </dd>
                </div>

                <div className="bg-cornsilk/80 dark:bg-forest-deep/85 rounded-xl p-3 border border-caramel/40 dark:border-olive/55">
                  <dt className="text-xs font-semibold text-olive dark:text-caramel uppercase tracking-wider">
                    Editorial
                  </dt>
                  <dd className="font-semibold text-forest dark:text-cornsilk mt-0.5">
                    {detail.editorial}
                  </dd>
                </div>

                <div className="bg-cornsilk/80 dark:bg-forest-deep/85 rounded-xl p-3 border border-caramel/40 dark:border-olive/55">
                  <dt className="text-xs font-semibold text-olive dark:text-caramel uppercase tracking-wider">
                    Fecha de publicación
                  </dt>
                  <dd className="font-semibold text-forest dark:text-cornsilk mt-0.5">
                    {detail.fecha_publicacion}
                  </dd>
                </div>

                <div className="bg-cornsilk/80 dark:bg-forest-deep/85 rounded-xl p-3 border border-caramel/40 dark:border-olive/55">
                  <dt className="text-xs font-semibold text-olive dark:text-caramel uppercase tracking-wider">
                    Número de páginas
                  </dt>
                  <dd className="font-semibold text-forest dark:text-cornsilk mt-0.5">
                    {detail.numero_paginas} páginas
                  </dd>
                </div>

                <div className="bg-cornsilk/80 dark:bg-forest-deep/85 rounded-xl p-3 border border-caramel/40 dark:border-olive/55">
                  <dt className="text-xs font-semibold text-olive dark:text-caramel uppercase tracking-wider">
                    Sección
                  </dt>
                  <dd className="font-semibold text-forest dark:text-cornsilk mt-0.5">
                    {detail.seccion}
                  </dd>
                </div>

                <div className="bg-cornsilk/80 dark:bg-forest-deep/85 rounded-xl p-3 border border-caramel/40 dark:border-olive/55">
                  <dt className="text-xs font-semibold text-olive dark:text-caramel uppercase tracking-wider">
                    Inventario
                  </dt>
                  <dd className="font-semibold text-forest dark:text-cornsilk mt-0.5">
                    <span>Disponibles: {disponibles}</span>
                    <span className="text-caramel mx-1.5">/</span>
                    <span>Totales: {totales}</span>
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-caramel/35 dark:border-olive/50">
            <p className="text-xs text-olive dark:text-caramel/90">
              {hasStock
                ? 'Ejemplar disponible en estantería para préstamo inmediato.'
                : 'No hay ejemplares disponibles para separar en este momento.'}
            </p>
            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-olive/45 dark:border-olive text-sm font-semibold text-forest dark:text-cornsilk hover:bg-cornsilk dark:hover:bg-forest-deep transition-colors"
              >
                Cerrar
              </button>
              <button
                type="button"
                disabled={!hasStock}
                onClick={() => hasStock && onOpenSeparate(detail)}
                className={`px-6 py-2.5 rounded-xl text-sm font-bold tracking-wider transition-all ${
                  hasStock
                    ? 'bg-copper hover:bg-copper-dark text-cornsilk shadow-sm'
                    : 'bg-forest/10 dark:bg-cornsilk/10 text-olive/55 dark:text-cornsilk/35 border border-forest/10 dark:border-cornsilk/10 cursor-not-allowed'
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
