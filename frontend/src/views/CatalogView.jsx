import { useCallback, useEffect, useMemo, useState } from 'react';
import { getBooks } from '../api/client';
import BookCover from '../components/BookCover';

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export default function CatalogView({
  refreshKey,
  onSelectBook,
  onOpenSeparate,
  onOpenAddBook,
}) {
  const [books, setBooks] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCatalog = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getBooks();
      setBooks(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'No fue posible cargar el catálogo de libros.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog, refreshKey]);

  const filteredBooks = useMemo(() => {
    const query = normalizeText(searchTerm.trim());
    if (!query) return books;

    return books.filter((book) => {
      const searchableFields = [
        book.titulo,
        book.autor,
        book.sku,
        book.editorial,
        book.seccion,
      ];
      return searchableFields.some((field) => normalizeText(field).includes(query));
    });
  }, [books, searchTerm]);

  const handleSeparateClick = (e, book) => {
    e.stopPropagation();
    if (Number(book.ejemplares_disponibles ?? 0) <= 0) return;
    if (onOpenSeparate) {
      onOpenSeparate(book);
    } else {
      onSelectBook(book);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-forest dark:text-cornsilk">
            Catálogo de Libros
          </h1>
          <p className="text-sm text-olive dark:text-caramel/90 mt-1">
            Explora las ediciones disponibles, revisa su ficha bibliográfica o separa un ejemplar.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchCatalog}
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

      {/* Buscador en tiempo real */}
      <div className="bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl border border-caramel/40 dark:border-olive/60 p-4 shadow-editorial dark:shadow-editorial-dark transition-colors">
        <div className="relative">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-5 h-5 text-olive dark:text-caramel absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar en tiempo real por título, autor, SKU, editorial o sección..."
            aria-label="Buscar libros en el catálogo"
            className="w-full rounded-xl border border-caramel/55 dark:border-olive bg-cornsilk/70 dark:bg-forest-deep focus:bg-cornsilk-paper dark:focus:bg-forest pl-11 pr-10 py-3 text-sm text-forest dark:text-cornsilk placeholder:text-olive/70 dark:placeholder:text-caramel/55 focus:border-copper dark:focus:border-caramel focus:ring-2 focus:ring-copper/20 dark:focus:ring-caramel/20 focus:outline-none transition-colors"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-olive dark:text-caramel hover:text-copper dark:hover:text-cornsilk"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="w-4 h-4"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          )}
        </div>
        {!isLoading && !error && (
          <p className="text-xs text-olive dark:text-caramel/85 mt-2.5 px-1">
            Mostrando <strong className="font-semibold text-forest dark:text-cornsilk">{filteredBooks.length}</strong> de{' '}
            <strong className="font-semibold text-forest dark:text-cornsilk">{books.length}</strong> título(s) en estantería
          </p>
        )}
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
            onClick={fetchCatalog}
            className="px-4 py-1.5 rounded-xl bg-copper hover:bg-copper-dark text-cornsilk text-xs font-semibold transition-colors"
          >
            Reintentar
          </button>
        </div>
      )}

      {isLoading && !error ? (
        <div className="space-y-4">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl border border-caramel/40 dark:border-olive/60 p-5 animate-pulse flex flex-col sm:flex-row gap-5"
            >
              <div className="w-24 sm:w-28 aspect-[2/3] rounded-lg bg-caramel/25 dark:bg-olive/40 shrink-0" />
              <div className="flex-1 space-y-3 py-1">
                <div className="h-6 bg-caramel/25 dark:bg-olive/40 rounded w-1/2" />
                <div className="h-4 bg-caramel/20 dark:bg-olive/30 rounded w-1/3" />
                <div className="h-4 bg-caramel/20 dark:bg-olive/30 rounded w-2/3" />
              </div>
              <div className="sm:w-48 flex sm:flex-col justify-between sm:justify-center gap-3">
                <div className="h-7 bg-caramel/25 dark:bg-olive/40 rounded-full w-36 sm:ml-auto" />
                <div className="h-10 bg-caramel/25 dark:bg-olive/40 rounded-xl w-32 sm:w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : !error && books.length === 0 ? (
        <div className="bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl border border-caramel/40 dark:border-olive/60 p-12 text-center shadow-editorial dark:shadow-editorial-dark">
          <div className="w-14 h-14 rounded-2xl bg-caramel/20 dark:bg-forest-deep text-copper dark:text-caramel flex items-center justify-center mx-auto mb-4 border border-caramel/50 dark:border-olive">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              className="w-7 h-7"
            >
              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
            </svg>
          </div>
          <h2 className="font-serif text-xl font-bold text-forest dark:text-cornsilk">
            El catálogo está vacío
          </h2>
          <p className="text-sm text-olive dark:text-caramel/85 mt-1">
            Comienza incorporando el primer volumen a los estantes de Bibliotheque.
          </p>
          <button
            type="button"
            onClick={onOpenAddBook}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-copper hover:bg-copper-dark text-cornsilk text-sm font-semibold shadow-sm transition-colors"
          >
            <span>+ Agregar libro</span>
          </button>
        </div>
      ) : !error && filteredBooks.length === 0 ? (
        <div className="bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl border border-caramel/40 dark:border-olive/60 p-10 text-center shadow-editorial dark:shadow-editorial-dark">
          <h2 className="font-serif text-xl font-bold text-forest dark:text-cornsilk">
            Sin coincidencias en el archivo
          </h2>
          <p className="text-sm text-olive dark:text-caramel/85 mt-1">
            No se encontraron títulos que coincidan con &ldquo;{searchTerm}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="mt-3 text-sm font-semibold text-copper dark:text-caramel hover:underline"
          >
            Limpiar término de búsqueda
          </button>
        </div>
      ) : (
        !error && (
          /* Lista vertical detallada estilo Goodreads */
          <div className="bg-cornsilk-paper dark:bg-forest-elevated rounded-2xl border border-caramel/40 dark:border-olive/60 shadow-editorial dark:shadow-editorial-dark divide-y divide-caramel/30 dark:divide-olive/45 overflow-hidden">
            {filteredBooks.map((book) => {
              const disponibles = Number(book.ejemplares_disponibles ?? 0);
              const totales = Number(book.ejemplares_totales ?? 0);
              const hasStock = disponibles > 0;

              return (
                <article
                  key={book.id}
                  className="group p-5 sm:p-6 hover:bg-cornsilk/60 dark:hover:bg-forest/45 transition-colors flex flex-col sm:flex-row items-start sm:items-stretch gap-5"
                >
                  {/* Columna izquierda: Portada vertical clásica */}
                  <button
                    type="button"
                    onClick={() => onSelectBook(book)}
                    aria-label={`Ver ficha completa de ${book.titulo}`}
                    className="mx-auto sm:mx-0 shrink-0 focus:outline-none focus:ring-2 focus:ring-copper dark:focus:ring-caramel rounded-lg"
                  >
                    <BookCover
                      portadaUrl={book.portada_url}
                      titulo={book.titulo}
                      className="w-28 sm:w-28 md:w-32 aspect-[2/3] rounded-lg group-hover:scale-[1.02] transition-transform"
                    />
                  </button>

                  {/* Columna central: Ficha bibliográfica visible */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between space-y-3 w-full">
                    <div>
                      <button
                        type="button"
                        onClick={() => onSelectBook(book)}
                        className="text-left focus:outline-none group/title"
                      >
                        <h2 className="font-serif text-xl sm:text-2xl font-bold text-forest dark:text-cornsilk group-hover/title:text-copper dark:group-hover/title:text-caramel leading-snug transition-colors">
                          {book.titulo}
                        </h2>
                      </button>
                      <p className="text-sm sm:text-base text-olive dark:text-caramel mt-1">
                        por <span className="font-semibold text-forest/90 dark:text-cornsilk">{book.autor}</span>
                      </p>

                      {/* Fila limpia de metadatos clave */}
                      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 mt-3.5 text-xs sm:text-[13px]">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-semibold bg-caramel/25 dark:bg-olive/55 text-forest dark:text-cornsilk border border-caramel/50 dark:border-olive">
                          {book.seccion}
                        </span>

                        <span className="text-olive dark:text-cornsilk/85">
                          <strong className="font-semibold text-forest dark:text-caramel">
                            Editorial:
                          </strong>{' '}
                          {book.editorial}
                        </span>

                        <span className="text-caramel/80 dark:text-olive select-none">•</span>

                        <span className="text-olive dark:text-cornsilk/85">
                          {book.numero_paginas} págs.
                        </span>

                        <span className="text-caramel/80 dark:text-olive select-none">•</span>

                        <span className="text-olive dark:text-cornsilk/80">
                          Pub. {book.fecha_publicacion}
                        </span>

                        <span className="inline-flex items-center px-2 py-0.5 rounded-md font-mono text-xs bg-cornsilk dark:bg-forest-deep text-olive dark:text-caramel border border-caramel/40 dark:border-olive/70">
                          SKU: {book.sku}
                        </span>
                      </div>
                    </div>

                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => onSelectBook(book)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-copper dark:text-caramel hover:underline focus:outline-none"
                      >
                        <span>Ver ficha técnica completa</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                  </div>

                  {/* Columna derecha: Disponibilidad y Acción SEPARAR */}
                  <div className="w-full sm:w-52 shrink-0 pt-3.5 sm:pt-0 border-t sm:border-t-0 sm:border-l border-caramel/30 dark:border-olive/45 sm:pl-5 flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                        hasStock
                          ? 'bg-olive text-cornsilk border-olive'
                          : 'bg-copper/15 text-copper border-copper/55 dark:bg-copper/30 dark:text-caramel dark:border-copper'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-1.5 rounded-full ${
                          hasStock ? 'bg-cornsilk' : 'bg-copper dark:bg-caramel'
                        }`}
                      />
                      <span>
                        {disponibles} de {totales} disponibles
                      </span>
                    </span>

                    <button
                      type="button"
                      disabled={!hasStock}
                      onClick={(e) => handleSeparateClick(e, book)}
                      className={`w-auto sm:w-full px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold tracking-wider transition-all ${
                        hasStock
                          ? 'bg-copper hover:bg-copper-dark text-cornsilk shadow-sm'
                          : 'bg-forest/10 dark:bg-cornsilk/10 text-olive/55 dark:text-cornsilk/35 border border-forest/10 dark:border-cornsilk/10 cursor-not-allowed'
                      }`}
                    >
                      SEPARAR
                    </button>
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
