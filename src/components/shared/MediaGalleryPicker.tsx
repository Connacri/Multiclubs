import React, { useId, useState } from 'react';
import { Images, Loader2, Plus, Trash2 } from 'lucide-react';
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
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const setBusy = (next: boolean) => {
    setUploading(next);
    onUploadingChange?.(next);
  };

  const handleFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

    const remaining = Math.max(0, maxImages - images.length);
    if (remaining === 0) {
      setError(`Maximum ${maxImages} images autorisées.`);
      return;
    }

    setError('');
    setBusy(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of picked.slice(0, remaining)) {
        const res = await uploadMediaWithFallback(file, folder, {
          ownerId: ownerId || folder,
        });
        if (res.url) uploadedUrls.push(res.url);
      }
      if (uploadedUrls.length > 0) {
        onChange(Array.from(new Set([...images, ...uploadedUrls])));
      } else {
        setError('Aucune image valide n’a pu être ajoutée.');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Échec de l’envoi des images vers Supabase.'
      );
    } finally {
      setBusy(false);
    }
  };

  const removeAt = (idx: number) => {
    onChange(images.filter((_, i) => i !== idx));
  };

  return (
    <div className="rounded-2xl border border-petrol-200/70 bg-petrol-50/60 p-3.5 space-y-3 dark:border-white/15 dark:bg-white/5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-bold text-petrol-900 dark:text-white">
            <Images className="h-4 w-4 text-apricot-600 shrink-0" />
            <span>
              {label} ({images.length}/{maxImages})
            </span>
          </p>
          {helperText && (
            <p className="text-[11px] text-petrol-600 dark:text-slate-300 mt-0.5">
              {helperText}
            </p>
          )}
        </div>

        <div>
          <input
            id={inputId}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,.jfif,.jpg,.jpeg"
            onChange={(e) => void handleFilesChange(e)}
            disabled={uploading || images.length >= maxImages}
            className="sr-only"
          />
          <label
            htmlFor={inputId}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-petrol-200 bg-white px-3.5 text-xs font-bold text-petrol-900 transition dark:border-white/15 dark:bg-petrol-900 dark:text-white ${
              uploading || images.length >= maxImages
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
          </label>
        </div>
      </div>

      {images.length > 0 && (
        <div className="space-y-2.5">
          <div className="relative h-32 w-full overflow-hidden rounded-2xl bg-petrol-900/10">
            <AutoImageCarousel
              images={images}
              alt={label}
              showControlsOnHover={false}
            />
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {images.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-petrol-200 bg-white dark:border-white/15"
              >
                <img
                  src={url}
                  alt={`Image ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  aria-label="Supprimer cette image"
                  className="absolute right-1 top-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-petrol-950/75 text-white hover:bg-rose-600 transition cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-xl bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </p>
      )}
    </div>
  );
}
