import { useCallback, useEffect, useState } from 'react';
import { getLoans, getUpcomingLoans } from './api/client';
import AddBookModal from './components/AddBookModal';
import BookDetailModal from './components/BookDetailModal';
import Header from './components/Header';
import LoanDetailModal from './components/LoanDetailModal';
import SeparateBookModal from './components/SeparateBookModal';
import CatalogView from './views/CatalogView';
import GeneralView from './views/GeneralView';
import SeparatedView from './views/SeparatedView';

export default function App() {
  const [activeView, setActiveView] = useState('GENERAL');
  const [refreshKey, setRefreshKey] = useState(0);

  // Contadores opcionales para badges del Header
  const [upcomingCount, setUpcomingCount] = useState(0);
  const [separatedCount, setSeparatedCount] = useState(0);

  // Estados de modales
  const [isAddBookOpen, setIsAddBookOpen] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);
  const [bookToSeparate, setBookToSeparate] = useState(null);
  const [selectedLoan, setSelectedLoan] = useState(null);

  // Aviso temporal de confirmación
  const [toastMessage, setToastMessage] = useState('');

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return undefined;
    const timer = setTimeout(() => setToastMessage(''), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  // Sincronización silenciosa de contadores de navegación
  useEffect(() => {
    let cancelled = false;

    getUpcomingLoans()
      .then((data) => {
        if (!cancelled && Array.isArray(data)) setUpcomingCount(data.length);
      })
      .catch(() => {});

    getLoans()
      .then((data) => {
        if (!cancelled && Array.isArray(data)) setSeparatedCount(data.length);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const handleBookCreated = useCallback(
    (createdBook) => {
      triggerRefresh();
      showToast(`Libro "${createdBook?.titulo || 'nuevo'}" agregado al catálogo.`);
    },
    [triggerRefresh, showToast]
  );

  const handleLoanCreated = useCallback(
    (createdLoan) => {
      setBookToSeparate(null);
      setSelectedBook(null);
      triggerRefresh();
      showToast(
        `Préstamo registrado para "${createdLoan?.libro_titulo || 'libro'}" (${createdLoan?.nombre_solicitante || ''}).`
      );
    },
    [triggerRefresh, showToast]
  );

  const handleLoanReturned = useCallback(
    (returnedLoan) => {
      setSelectedLoan(null);
      triggerRefresh();
      showToast(
        `Se marcó como devuelto "${returnedLoan?.libro_titulo || 'el préstamo'}". Stock actualizado.`
      );
    },
    [triggerRefresh, showToast]
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenAddBook={() => setIsAddBookOpen(true)}
        upcomingCount={upcomingCount}
        separatedCount={separatedCount}
      />

      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md rounded-2xl bg-slate-900 text-white px-4 py-3 shadow-xl border border-slate-700 flex items-center gap-3 text-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          <span className="flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage('')}
            aria-label="Cerrar notificación"
            className="text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeView === 'GENERAL' && (
          <GeneralView
            refreshKey={refreshKey}
            onSelectLoan={setSelectedLoan}
            onCountChange={setUpcomingCount}
          />
        )}

        {activeView === 'CATALOGO' && (
          <CatalogView
            refreshKey={refreshKey}
            onSelectBook={setSelectedBook}
            onOpenAddBook={() => setIsAddBookOpen(true)}
          />
        )}

        {activeView === 'SEPARADOS' && (
          <SeparatedView
            refreshKey={refreshKey}
            onSelectLoan={setSelectedLoan}
            onLoanReturned={handleLoanReturned}
            onCountChange={setSeparatedCount}
          />
        )}
      </main>

      {/* Modales globales y contextuales */}
      <AddBookModal
        isOpen={isAddBookOpen}
        onClose={() => setIsAddBookOpen(false)}
        onBookCreated={handleBookCreated}
      />

      <BookDetailModal
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
        onOpenSeparate={(freshBook) => setBookToSeparate(freshBook)}
      />

      <SeparateBookModal
        book={bookToSeparate}
        isOpen={Boolean(bookToSeparate)}
        onClose={() => setBookToSeparate(null)}
        onLoanCreated={handleLoanCreated}
      />

      <LoanDetailModal
        loan={selectedLoan}
        onClose={() => setSelectedLoan(null)}
        onLoanReturned={handleLoanReturned}
      />
    </div>
  );
}
