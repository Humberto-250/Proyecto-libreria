const NAV_ITEMS = [
  { id: 'GENERAL', label: 'GENERAL' },
  { id: 'CATALOGO', label: 'CATÁLOGO' },
  { id: 'SEPARADOS', label: 'SEPARADOS' },
];

export default function Header({
  activeView,
  onSelectView,
  onOpenAddBook,
  upcomingCount = 0,
  separatedCount = 0,
}) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
          {/* Identidad de la aplicación */}
          <button
            type="button"
            onClick={() => onSelectView('GENERAL')}
            className="flex items-center gap-3 text-left group focus:outline-none"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm group-hover:bg-indigo-700 transition-colors">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5"
              >
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
              </svg>
            </div>
            <div>
              <span className="block text-lg font-bold tracking-tight text-slate-900 leading-none">
                Bibliotheque
              </span>
              <span className="block text-xs text-slate-500 mt-0.5">
                Gestión de Catálogo y Préstamos
              </span>
            </div>
          </button>

          {/* Navegación principal entre vistas */}
          <nav
            aria-label="Vistas principales"
            className="order-3 w-full md:order-2 md:w-auto flex items-center justify-center bg-slate-100 p-1 rounded-xl border border-slate-200/70"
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
                  className={`flex-1 md:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold tracking-wide transition-all ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                  }`}
                >
                  <span>{item.label}</span>
                  {badgeCount > 0 && (
                    <span
                      className={`inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full text-[11px] font-bold ${
                        item.id === 'GENERAL'
                          ? isActive
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-amber-100 text-amber-800'
                          : isActive
                            ? 'bg-indigo-400 text-slate-950'
                            : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Acción global permanente */}
          <div className="order-2 md:order-3">
            <button
              type="button"
              onClick={onOpenAddBook}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-sm font-semibold shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
              >
                <path d="M12 5v14" />
                <path d="M5 12h14" />
              </svg>
              <span>Agregar libro</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
