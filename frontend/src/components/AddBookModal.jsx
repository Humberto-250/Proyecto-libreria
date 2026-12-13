import { useEffect, useState } from 'react';
import { createBook } from '../api/client';

const INITIAL_FORM = {
  titulo: '',
  autor: '',
  fecha_publicacion: '',
  sku: '',
  editorial: '',
  numero_paginas: '',
  seccion: '',
  ejemplares_totales: '1',
};

const SUGGESTED_SECTIONS = [
  'Literatura',
  'Ciencias',
  'Historia',
  'Tecnología',
  'Filosofía',
  'Arte',
  'Ingeniería',
  'Derecho',
];

export default function AddBookModal({ isOpen, onClose, onBookCreated }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setForm(INITIAL_FORM);
      setCoverFile(null);
      setCoverPreview(null);
      setError('');
      setIsSubmitting(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!coverFile) {
      setCoverPreview(null);
      return undefined;
    }
    const objectUrl = URL.createObjectURL(coverFile);
    setCoverPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [coverFile]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setCoverFile(null);
      return;
    }
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type) && !file.type.startsWith('image/')) {
      setError('Selecciona una imagen válida en formato JPG, PNG o WEBP.');
      e.target.value = '';
      return;
    }
    setError('');
    setCoverFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const titulo = form.titulo.trim();
    const autor = form.autor.trim();
    const fechaPublicacion = form.fecha_publicacion.trim();
    const sku = form.sku.trim();
    const editorial = form.editorial.trim();
    const seccion = form.seccion.trim();
    const numeroPaginas = Number(form.numero_paginas);
    const ejemplaresTotales = Number(form.ejemplares_totales);

    if (!titulo || !autor || !fechaPublicacion || !sku || !editorial || !seccion) {
      setError('Todos los campos de texto y la fecha de publicación son obligatorios.');
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaPublicacion)) {
      setError('La fecha de publicación debe tener el formato YYYY-MM-DD.');
      return;
    }

    if (!Number.isInteger(numeroPaginas) || numeroPaginas <= 0) {
      setError('El número de páginas debe ser un entero mayor a 0.');
      return;
    }

    if (!Number.isInteger(ejemplaresTotales) || ejemplaresTotales < 1) {
      setError('La cantidad de ejemplares totales debe ser un entero mayor o igual a 1.');
      return;
    }

    const formData = new FormData();
    formData.append('titulo', titulo);
    formData.append('autor', autor);
    formData.append('fecha_publicacion', fechaPublicacion);
    formData.append('sku', sku);
    formData.append('editorial', editorial);
    formData.append('numero_paginas', String(numeroPaginas));
    formData.append('seccion', seccion);
    formData.append('ejemplares_totales', String(ejemplaresTotales));

    if (coverFile) {
      formData.append('portada', coverFile);
    }

    setIsSubmitting(true);
    setError('');

    try {
      const createdBook = await createBook(formData);
      onBookCreated(createdBook);
      onClose();
    } catch (err) {
      setError(err.message || 'No fue posible registrar el libro.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-book-title"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl my-8 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div>
            <h2 id="add-book-title" className="text-lg font-bold text-slate-900">
              Agregar nuevo libro
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Registra la ficha bibliográfica completa en el catálogo
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Cerrar modal"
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="book-titulo" className="block text-sm font-semibold text-slate-700 mb-1">
                Título <span className="text-red-500">*</span>
              </label>
              <input
                id="book-titulo"
                name="titulo"
                type="text"
                required
                value={form.titulo}
                onChange={handleChange}
                placeholder="Ej. Cien años de soledad"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="book-autor" className="block text-sm font-semibold text-slate-700 mb-1">
                Autor <span className="text-red-500">*</span>
              </label>
              <input
                id="book-autor"
                name="autor"
                type="text"
                required
                value={form.autor}
                onChange={handleChange}
                placeholder="Ej. Gabriel García Márquez"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="book-editorial" className="block text-sm font-semibold text-slate-700 mb-1">
                Editorial <span className="text-red-500">*</span>
              </label>
              <input
                id="book-editorial"
                name="editorial"
                type="text"
                required
                value={form.editorial}
                onChange={handleChange}
                placeholder="Ej. Editorial Sudamericana"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="book-sku" className="block text-sm font-semibold text-slate-700 mb-1">
                SKU <span className="text-red-500">*</span>
              </label>
              <input
                id="book-sku"
                name="sku"
                type="text"
                required
                value={form.sku}
                onChange={handleChange}
                placeholder="Ej. BIB-LIT-001"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="book-seccion" className="block text-sm font-semibold text-slate-700 mb-1">
                Sección <span className="text-red-500">*</span>
              </label>
              <input
                id="book-seccion"
                name="seccion"
                type="text"
                list="bibliotheque-sections"
                required
                value={form.seccion}
                onChange={handleChange}
                placeholder="Ej. Literatura"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
              <datalist id="bibliotheque-sections">
                {SUGGESTED_SECTIONS.map((sec) => (
                  <option key={sec} value={sec} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="book-fecha-publicacion"
                className="block text-sm font-semibold text-slate-700 mb-1"
              >
                Fecha de publicación <span className="text-red-500">*</span>
              </label>
              <input
                id="book-fecha-publicacion"
                name="fecha_publicacion"
                type="date"
                required
                value={form.fecha_publicacion}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="book-paginas" className="block text-sm font-semibold text-slate-700 mb-1">
                  Páginas <span className="text-red-500">*</span>
                </label>
                <input
                  id="book-paginas"
                  name="numero_paginas"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.numero_paginas}
                  onChange={handleChange}
                  placeholder="471"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="book-ejemplares"
                  className="block text-sm font-semibold text-slate-700 mb-1"
                >
                  Ejemplares <span className="text-red-500">*</span>
                </label>
                <input
                  id="book-ejemplares"
                  name="ejemplares_totales"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.ejemplares_totales}
                  onChange={handleChange}
                  placeholder="1"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="book-portada" className="block text-sm font-semibold text-slate-700 mb-1">
                Imagen de portada <span className="text-slate-400 font-normal">(opcional · JPG, PNG, WEBP)</span>
              </label>
              <div className="flex items-center gap-4">
                {coverPreview && (
                  <img
                    src={coverPreview}
                    alt="Vista previa de portada"
                    className="w-16 h-22 object-cover rounded-lg border border-slate-200 shadow-sm shrink-0"
                  />
                )}
                <div className="flex-1">
                  <input
                    id="book-portada"
                    name="portada"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/*"
                    onChange={handleFileChange}
                    className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
                  />
                </div>
              </div>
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
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? 'Guardando...' : 'Agregar libro'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
