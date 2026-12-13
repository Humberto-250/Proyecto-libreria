import { useCallback, useEffect, useMemo, useState } from 'react';
import { getBooks } from '../api/client';
import BookCover from '../components/BookCover';

function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export default function CatalogView({ refreshKey, onSelectBook, onOpenAddBook }) {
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

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Catálogo de Libros</h1>
          <p className="text-sm text-slate-600 mt-1">
            Consulta la ficha técnica completa y disponibilidad de cada título.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchCatalog}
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

      {/* Buscador en tiempo real */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="relative">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
            className="w-full rounded-xl border border-slate-300 bg-slate-50/60 focus:bg-white pl-11 pr-10 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none transition-colors"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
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
          <p className="text-xs text-slate-500 mt-2 px-1">
            Mostrando <strong className="text-slate-700">{filteredBooks.length}</strong> de{' '}
            <strong className="text-slate-700">{books.length}</strong> libro(s)
          </p>
        )}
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
            onClick={fetchCatalog}
            className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
          >
            Reintentar
          </button>
        </div>
      )}

      {isLoading && !error ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="bg-white rounded-2xl border border-slate-200 p-4 animate-pulse space-y-3"
            >
              <div className="w-full aspect-[2/3] rounded-xl bg-slate-200" />
              <div className="h-4 bg-slate-200 rounded w-3/4" />
              <div className="h-3 bg-slate-200 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : !error && books.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4 border border-indigo-200/70">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="w-7 h-7"
            >
              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
            </svg>
          </div>
          <h2 className="text-base font-bold text-slate-900">El catálogo está vacío</h2>
          <p className="text-sm text-slate-500 mt-1">
            Comienza registrando el primer libro de la biblioteca.
          </p>
          <button
            type="button"
            onClick={onOpenAddBook}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            Agregar libro
          </button>
        </div>
      ) : !error && filteredBooks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Sin coincidencias</h2>
          <p className="text-sm text-slate-500 mt-1">
            No se encontraron libros que coincidan con &ldquo;{searchTerm}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="mt-3 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Limpiar filtro
          </button>
        </div>
      ) : (
        !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filteredBooks.map((book) => {
              const disponibles = Number(book.ejemplares_disponibles ?? 0);
              const totales = Number(book.ejemplares_totales ?? 0);
              const hasStock = disponibles > 0;

              return (
                <article
                  key={book.id}
                  onClick={() => onSelectBook(book)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectBook(book);
                    }
                  }}
                  className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg hover:border-indigo-300 transition-all cursor-pointer flex flex-col"
                >
                  <div className="relative p-3 pb-0">
                    <BookCover
                      portadaUrl={book.portada_url}
                      titulo={book.titulo}
                      className="w-full aspect-[2/3] rounded-xl group-hover:scale-[1.01] transition-transform"
                    />
                    <span
                      className={`absolute top-5 right-5 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm ${
                        hasStock
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800/90 text-slate-200'
                      }`}
                    >
                      {hasStock ? `${disponibles}/${totales} disp.` : 'Agotado'}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600 truncate">
                          {book.seccion}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400 truncate">
                          {book.sku}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 line-clamp-2 group-hover:text-indigo-700 transition-colors">
                        {book.titulo}
                      </h3>
                      <p className="text-sm text-slate-600 line-clamp-1 mt-0.5">{book.autor}</p>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span className="truncate">{book.editorial}</span>
                      <span className="font-semibold text-indigo-600 shrink-0 ml-2">
                        Ver ficha →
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
