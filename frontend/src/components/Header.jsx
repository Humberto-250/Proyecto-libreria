const NAV_ITEMS = [
  { id: 'GENERAL', label: 'GENERAL' },
  { id: 'CATALOGO', label: 'CATÁLOGO' },
  { id: 'SEPARADOS', label: 'SEPARADOS' },
];

export default function Header({
  activeView,
  onSelectView,
  onOpenAddBook,
  theme = 'light',
  onToggleTheme,
  upcomingCount = 0,
  separatedCount = 0,
}) {
  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-30 bg-cornsilk-paper/95 dark:bg-forest-deep/95 backdrop-blur-md border-b border-caramel/45 dark:border-olive/60 shadow-editorial dark:shadow-editorial-dark transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-3.5">
        {/* Fila superior: Marca Bibliotheque a la izquierda + Selector de tema a la derecha */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectView('GENERAL')}
            className="flex items-center gap-3.5 text-left group focus:outline-none"
          >
            <div className="w-11 h-11 rounded-xl bg-cornsilk dark:bg-forest-elevated border border-caramel/60 dark:border-olive text-copper dark:text-caramel flex items-center justify-center shadow-sm group-hover:border-copper dark:group-hover:border-caramel transition-colors shrink-0">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-6 h-6"
              >
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
              </svg>
            </div>
            <div>
              <span className="block font-serif text-3xl sm:text-4xl font-bold tracking-tight text-forest dark:text-cornsilk leading-none">
                Bibliotheque
              </span>
              <span className="hidden sm:block text-xs font-medium text-olive dark:text-caramel/90 mt-1 tracking-wide">
                Archivo Bibliográfico &amp; Gestión de Préstamos
              </span>
            </div>
          </button>

          {/* Interruptor Modo Claro (Papel) / Modo Oscuro (Biblioteca Nocturna) */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Cambiar a Modo Claro (Papel)' : 'Cambiar a Modo Oscuro (Biblioteca Nocturna)'}
            title={isDark ? 'Cambiar a Modo Claro (Papel)' : 'Cambiar a Modo Oscuro (Biblioteca Nocturna)'}
            className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-cornsilk dark:bg-forest-elevated border border-caramel/55 dark:border-olive hover:border-copper dark:hover:border-caramel text-forest dark:text-cornsilk text-xs font-semibold shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-copper/40 dark:focus:ring-caramel/40"
          >
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                isDark
                  ? 'bg-caramel/20 text-caramel'
                  : 'bg-caramel/30 text-copper'
              }`}
            >
              {isDark ? (
                /* Ícono Luna (Modo Oscuro activo) */
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-3.5 h-3.5"
                >
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              ) : (
                /* Ícono Sol (Modo Claro activo) */
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2" />
                  <path d="M12 20v2" />
                  <path d="m4.93 4.93 1.41 1.41" />
                  <path d="m17.66 17.66 1.41 1.41" />
                  <path d="M2 12h2" />
                  <path d="M20 12h2" />
                  <path d="m6.34 17.66-1.41 1.41" />
                  <path d="m19.07 4.93-1.41 1.41" />
                </svg>
              )}
            </span>
            <span className="hidden xs:inline sm:inline">
              {isDark ? 'Modo Nocturno' : 'Modo Papel'}
            </span>
            <span
              aria-hidden="true"
              className="w-8 h-4 rounded-full bg-caramel/35 dark:bg-forest-deep border border-caramel/60 dark:border-olive relative transition-colors"
            >
              <span
                className={`absolute top-0.5 w-2.5 h-2.5 rounded-full transition-all ${
                  isDark
                    ? 'right-0.5 bg-caramel'
                    : 'left-0.5 bg-copper'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Fila inferior: Barra de navegación centrada + botón "+ Agregar libro" */}
        <div className="mt-3.5 pt-3 border-t border-caramel/35 dark:border-olive/45 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
          <nav
            aria-label="Vistas principales"
            className="inline-flex flex-wrap items-center justify-center gap-1 bg-cornsilk dark:bg-forest p-1 rounded-xl border border-caramel/45 dark:border-olive/60"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              const badgeCount =
                item.id === 'GENERAL'
                  ? upcomingCount
                  : item.id === 'SEPARADOS'
                    ? separatedCount
                    : 0;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold tracking-wide transition-all ${
                    isActive
                      ? 'bg-cornsilk-paper dark:bg-forest-elevated text-forest dark:text-cornsilk shadow-sm ring-1 ring-copper/60 dark:ring-caramel/70'
                      : 'text-olive dark:text-cornsilk/75 hover:text-forest dark:hover:text-cornsilk hover:bg-cornsilk-paper/60 dark:hover:bg-forest-elevated/50'
                  }`}
                >
                  <span>{item.label}</span>
                  {badgeCount > 0 && (
                    <span
                      className={`inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full text-[11px] font-bold ${
                        item.id === 'GENERAL'
                          ? 'bg-copper text-cornsilk'
                          : isActive
                            ? 'bg-olive text-cornsilk dark:bg-caramel dark:text-forest'
                            : 'bg-caramel/35 text-forest dark:bg-olive/60 dark:text-cornsilk'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0.5 left-3 right-3 h-0.5 rounded-full bg-copper dark:bg-caramel"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onOpenAddBook}
            className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-xl bg-copper hover:bg-copper-dark text-cornsilk text-xs sm:text-sm font-semibold tracking-wide shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-copper focus:ring-offset-2 focus:ring-offset-cornsilk dark:focus:ring-offset-forest"
          >
            <span className="text-base leading-none font-bold">+</span>
            <span>Agregar libro</span>
          </button>
        </div>
      </div>
    </header>
  );
}
