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
      <div
        className={`relative overflow-hidden bg-cornsilk dark:bg-forest-deep shadow-book dark:shadow-book-dark ring-1 ring-forest/15 dark:ring-caramel/20 ${className}`}
      >
        <img
          src={imageSrc}
          alt={`Portada de ${titulo || 'libro'}`}
          onError={() => setHasError(true)}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        {/* Sutil pliegue de lomo estilo libro físico */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/20 via-white/15 to-transparent"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden flex flex-col items-center justify-center bg-gradient-to-br from-cornsilk via-caramel/20 to-caramel/35 dark:from-forest-elevated dark:via-forest dark:to-forest-deep text-forest dark:text-cornsilk border border-caramel/60 dark:border-olive/80 shadow-book dark:shadow-book-dark p-3 text-center select-none ${className}`}
      aria-label={`Portada no disponible para ${titulo || 'libro'}`}
    >
      {/* Lomo decorativo izquierdo */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-copper/25 dark:bg-caramel/20 border-r border-copper/20 dark:border-caramel/20"
      />
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={
          compact
            ? 'w-5 h-5 text-copper dark:text-caramel shrink-0'
            : 'w-8 h-8 text-copper dark:text-caramel mb-2 shrink-0'
        }
      >
        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
        <path d="M8 7h6" />
        <path d="M8 11h8" />
      </svg>
      {!compact && (
        <span className="font-serif italic text-xs font-semibold text-forest/90 dark:text-cornsilk/90 line-clamp-3 leading-snug px-1.5">
          {titulo || 'Edición sin portada'}
        </span>
      )}
    </div>
  );
}
