import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';

export interface AutoImageCarouselProps {
  images: Array<string | undefined | null>;
  alt: string;
  intervalMs?: number;
  className?: string;
  imgClassName?: string;
  showControlsOnHover?: boolean;
}

export function AutoImageCarousel({
  images,
  alt,
  intervalMs = 3600,
  className = 'h-full w-full',
  imgClassName = 'h-full w-full object-cover',
  showControlsOnHover = true,
}: AutoImageCarouselProps) {
  const slides = useMemo(() => {
    if (!Array.isArray(images)) return [];
    return Array.from(
      new Set(
        images
          .map((u) => (typeof u === 'string' ? u.trim() : ''))
          .filter(Boolean)
      )
    );
  }, [images]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, true>>({});

  const safeIndex = slides.length > 0 ? index % slides.length : 0;

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setIndex((cur) => (cur + 1) % slides.length);
    }, Math.max(2000, intervalMs));
    return () => window.clearInterval(timer);
  }, [slides.length, paused, intervalMs]);

  if (slides.length === 0) return null;

  const go = (delta: number, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setIndex((cur) => (cur + delta + slides.length) % slides.length);
  };

  return (
    <div
      className={`group relative overflow-hidden ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {slides.map((src, i) => {
        const isActive = i === safeIndex;
        const isFailed = Boolean(failedUrls[src]);
        if (isFailed) {
          return (
            <div
              key={`${i}-${src.length}-${src.slice(-20)}`}
              className={`absolute inset-0 flex flex-col items-center justify-center gap-1 bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300 transition-opacity duration-500 ${
                isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <ImageOff className="h-5 w-5" />
              <span className="text-[11px] font-medium">Aperçu indisponible</span>
            </div>
          );
        }
        return (
          <img
            key={`${i}-${src.length}-${src.slice(-20)}`}
            src={src}
            alt={slides.length > 1 ? `${alt} (${i + 1}/${slides.length})` : alt}
            referrerPolicy="no-referrer"
            decoding="async"
            loading="eager"
            onError={() => {
              setFailedUrls((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
            }}
            className={`${imgClassName} absolute inset-0 max-h-full max-w-full transition-opacity duration-500 ease-in-out ${
              isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          />
        );
      })}

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => go(-1, e)}
            aria-label="Image précédente"
            className={`absolute left-2 top-1/2 -translate-y-1/2 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-petrol-950/70 text-white hover:bg-petrol-950/90 transition cursor-pointer ${
              showControlsOnHover ? 'opacity-0 group-hover:opacity-100 focus:opacity-100' : 'opacity-95'
            }`}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => go(1, e)}
            aria-label="Image suivante"
            className={`absolute right-2 top-1/2 -translate-y-1/2 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-petrol-950/70 text-white hover:bg-petrol-950/90 transition cursor-pointer ${
              showControlsOnHover ? 'opacity-0 group-hover:opacity-100 focus:opacity-100' : 'opacity-95'
            }`}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="pointer-events-auto absolute bottom-2 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-full bg-petrol-950/60 px-2 py-1">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Aller à l’image ${i + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  setIndex(i);
                }}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  i === safeIndex ? 'w-4 bg-apricot-400' : 'w-1.5 bg-white/65 hover:bg-white'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
