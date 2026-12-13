import { useEffect, useState } from 'react';
import { createLoan, getLocalTodayISO } from '../api/client';

export default function SeparateBookModal({ book, isOpen, onClose, onLoanCreated }) {
  const [form, setForm] = useState({
    matricula: '',
    nombre_solicitante: '',
    telefono: '',
    fecha_entrega: getLocalTodayISO(),
    fecha_devolucion: '',
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen && book) {
      setForm({
        matricula: '',
        nombre_solicitante: '',
        telefono: '',
        fecha_entrega: getLocalTodayISO(),
        fecha_devolucion: '',
      });
      setError('');
      setIsSubmitting(false);
    }
  }, [isOpen, book]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !book) return null;

  const disponibles = Number(book.ejemplares_disponibles ?? 0);
  const canSeparate = disponibles > 0;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!canSeparate) {
      setError('Este libro no cuenta con ejemplares disponibles para separar.');
      return;
    }

    const matricula = form.matricula.trim();
    const nombreSolicitante = form.nombre_solicitante.trim();
    const telefono = form.telefono.trim();
    const fechaEntrega = form.fecha_entrega.trim();
    const fechaDevolucion = form.fecha_devolucion.trim();

    if (!matricula || !nombreSolicitante || !telefono || !fechaEntrega || !fechaDevolucion) {
      setError('Todos los campos del formulario de separación son obligatorios.');
      return;
    }

    if (fechaDevolucion < fechaEntrega) {
      setError('La fecha de devolución debe ser igual o posterior a la fecha de entrega.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const createdLoan = await createLoan({
        libro_id: Number(book.id),
        matricula,
        nombre_solicitante: nombreSolicitante,
        telefono,
        fecha_entrega: fechaEntrega,
        fecha_devolucion: fechaDevolucion,
      });
      onLoanCreated(createdLoan);
      onClose();
    } catch (err) {
      setError(err.message || 'No fue posible registrar el préstamo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="separate-book-title"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg my-8 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div>
            <h2 id="separate-book-title" className="text-lg font-bold text-slate-900">
              Separar libro
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate max-w-sm">
              {book.titulo} · <span className="font-mono">{book.sku}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Cerrar formulario de separación"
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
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

          <div>
            <label htmlFor="loan-matricula" className="block text-sm font-semibold text-slate-700 mb-1">
              Matrícula <span className="text-red-500">*</span>
            </label>
            <input
              id="loan-matricula"
              name="matricula"
              type="text"
              required
              value={form.matricula}
              onChange={handleChange}
              placeholder="Ej. A01234567"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="loan-nombre" className="block text-sm font-semibold text-slate-700 mb-1">
              Nombre del solicitante <span className="text-red-500">*</span>
            </label>
            <input
              id="loan-nombre"
              name="nombre_solicitante"
              type="text"
              required
              value={form.nombre_solicitante}
              onChange={handleChange}
              placeholder="Ej. María Fernanda López"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="loan-telefono" className="block text-sm font-semibold text-slate-700 mb-1">
              Teléfono <span className="text-red-500">*</span>
            </label>
            <input
              id="loan-telefono"
              name="telefono"
              type="tel"
              required
              value={form.telefono}
              onChange={handleChange}
              placeholder="Ej. 5512345678"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="loan-fecha-entrega"
                className="block text-sm font-semibold text-slate-700 mb-1"
              >
                Fecha de entrega <span className="text-red-500">*</span>
              </label>
              <input
                id="loan-fecha-entrega"
                name="fecha_entrega"
                type="date"
                required
                value={form.fecha_entrega}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="loan-fecha-devolucion"
                className="block text-sm font-semibold text-slate-700 mb-1"
              >
                Fecha de devolución <span className="text-red-500">*</span>
              </label>
              <input
                id="loan-fecha-devolucion"
                name="fecha_devolucion"
                type="date"
                required
                min={form.fecha_entrega || undefined}
                value={form.fecha_devolucion}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !canSeparate}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold tracking-wide shadow-sm disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? 'Procesando...' : 'SEPARAR'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
