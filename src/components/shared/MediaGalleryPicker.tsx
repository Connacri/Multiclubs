import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ImageOff, Images, Loader2, Plus, Trash2 } from 'lucide-react';
import {
  uploadMediaWithFallback,
  type MediaBucketFolder,
} from '../../lib/supabaseStorage';
import { AutoImageCarousel } from './AutoImageCarousel';

export interface MediaGalleryPickerProps {
  label: string;
  helperText?: string;
  images: string[];
  onChange: (nextImages: string[]) => void;
  folder: MediaBucketFolder;
  ownerId?: string;
  maxImages?: number;
  onUploadingChange?: (uploading: boolean) => void;
}

class GalleryPreviewBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch() {
    // Keep the parent form usable even if image preview rendering fails.
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-28 w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
          <ImageOff className="h-4 w-4 shrink-0" />
          <span>Impossible d’afficher l’aperçu des images, mais le formulaire reste actif.</span>
        </div>
      );
    }
    return this.props.children;
  }
}

export function MediaGalleryPicker({
  label,
  helperText,
  images,
  onChange,
  folder,
  ownerId,
  maxImages = 8,
  onUploadingChange,
}: MediaGalleryPickerProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const mountedRef = useRef(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [failedThumbs, setFailedThumbs] = useState<Record<string, true>>({});

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const safeImages = useMemo(() => {
    if (!Array.isArray(images)) return [];
    return images.filter((u): u is string => typeof u === 'string' && u.trim().length > 0);
  }, [images]);

  const setBusy = (next: boolean) => {
    if (mountedRef.current) setUploading(next);
    onUploadingChange?.(next);
  };

  const handleOpenPicker = () => {
    if (uploading || safeImages.length >= maxImages) return;
    setError('');
    inputRef.current?.click();
  };

  const handleFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

    const remaining = Math.max(0, maxImages - safeImages.length);
    if (remaining === 0) {
      setError(`Maximum ${maxImages} images autorisées.`);
      return;
    }

    setError('');
    setBusy(true);
    try {
      const uploadedUrls: string[] = [];
      const errors: string[] = [];
      for (const file of picked.slice(0, remaining)) {
        try {
          const res = await uploadMediaWithFallback(file, folder, {
            ownerId: ownerId || folder,
          });
          if (res?.url) {
            uploadedUrls.push(res.url);
          } else {
            errors.push('Image trop volumineuse pour l’aperçu local (max 5 Mo).');
          }
        } catch (fileErr) {
          errors.push(
            fileErr instanceof Error
              ? fileErr.message
              : 'Échec de l’ajout d’une image.'
          );
        }
      }
      if (!mountedRef.current) return;
      if (uploadedUrls.length > 0) {
        onChange(Array.from(new Set([...safeImages, ...uploadedUrls])));
      }
      if (errors.length > 0) {
        setError(errors[0]);
      } else if (uploadedUrls.length === 0) {
        setError('Aucune image valide n’a pu être ajoutée.');
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : 'Échec de l’envoi des images.'
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const removeAt = (idx: number) => {
    onChange(safeImages.filter((_, i) => i !== idx));
  };

  return (
    <div className="w-full max-w-full min-w-0 rounded-2xl border border-petrol-200/70 bg-petrol-50/60 p-3.5 space-y-3 dark:border-white/15 dark:bg-white/5">
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xs font-bold text-petrol-900 dark:text-white">
            <Images className="h-4 w-4 text-apricot-600 shrink-0" />
            <span className="truncate">
              {label} ({safeImages.length}/{maxImages})
            </span>
          </p>
          {helperText && (
            <p className="text-[11px] text-petrol-600 dark:text-slate-300 mt-0.5 leading-snug">
              {helperText}
            </p>
          )}
        </div>

        <div className="relative shrink-0">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,.jfif,.jpg,.jpeg"
            onChange={(e) => void handleFilesChange(e)}
            disabled={uploading || safeImages.length >= maxImages}
            tabIndex={-1}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleOpenPicker}
            disabled={uploading || safeImages.length >= maxImages}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-petrol-200 bg-white px-3.5 text-xs font-bold text-petrol-900 transition dark:border-white/15 dark:bg-petrol-900 dark:text-white ${
              uploading || safeImages.length >= maxImages
                ? 'opacity-60 cursor-not-allowed'
                : 'hover:bg-petrol-50 dark:hover:bg-petrol-800 cursor-pointer'
            }`}
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-apricot-600" />
            ) : (
              <Plus className="h-3.5 w-3.5 text-apricot-600" />
            )}
            <span>{uploading ? 'Envoi…' : 'Ajouter des images'}</span>
          </button>
        </div>
      </div>

      {safeImages.length > 0 && (
        <GalleryPreviewBoundary key={safeImages.length}>
          <div className="w-full min-w-0 space-y-2.5">
            <div className="relative h-36 w-full min-w-0 max-w-full overflow-hidden rounded-2xl bg-petrol-900/10">
              <AutoImageCarousel
                images={safeImages}
                alt={label}
                showControlsOnHover={false}
              />
            </div>
            <div className="flex flex-wrap gap-2 w-full min-w-0">
              {safeImages.map((url, idx) => {
                const isFailed = Boolean(failedThumbs[url]);
                return (
                  <div
                    key={`${idx}-${url.length}-${url.slice(0, 16)}-${url.slice(-16)}`}
                    className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-petrol-200 bg-white dark:border-white/15 dark:bg-petrol-900"
                  >
                    {isFailed ? (
                      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-slate-400 dark:bg-slate-800">
                        <ImageOff className="h-4 w-4" />
                      </div>
                    ) : (
                      <img
                        src={url}
                        alt={`Image ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        decoding="async"
                        onError={() => {
                          setFailedThumbs((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
                        }}
                        className="h-full w-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => removeAt(idx)}
                      aria-label={`Supprimer l’image ${idx + 1}`}
                      className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-petrol-950/80 text-white hover:bg-rose-600 transition cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </GalleryPreviewBoundary>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200"
        >
          {error}
        </p>
      )}
    </div>
  );
}
