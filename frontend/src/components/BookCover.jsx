import { useEffect, useState } from 'react';
import { resolveCoverUrl } from '../api/client';

export default function BookCover({ portadaUrl, titulo, className = '', compact = false }) {
  const [hasError, setHasError] = useState(false);
  const imageSrc = resolveCoverUrl(portadaUrl);

  useEffect(() => {
    setHasError(false);
  }, [portadaUrl]);

  if (imageSrc && !hasError) {
    return (
      <img
        src={imageSrc}
        alt={`Portada de ${titulo || 'libro'}`}
        onError={() => setHasError(true)}
        className={`object-cover bg-slate-100 ${className}`}
        loading="lazy"
      />
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-indigo-50 text-slate-500 border border-slate-200/80 p-3 text-center select-none ${className}`}
      aria-label={`Portada no disponible para ${titulo || 'libro'}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={compact ? 'w-6 h-6 text-indigo-400 shrink-0' : 'w-10 h-10 text-indigo-400 mb-2 shrink-0'}
      >
        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
        <path d="M8 7h6" />
        <path d="M8 11h8" />
      </svg>
      {!compact && (
        <span className="text-xs font-medium text-slate-600 line-clamp-3 leading-snug px-1">
          {titulo || 'Sin portada'}
        </span>
      )}
    </div>
  );
}
