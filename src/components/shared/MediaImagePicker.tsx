import React, { useId, useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import {
  uploadMediaWithFallback,
  type MediaBucketFolder,
} from '../../lib/supabaseStorage';

export interface MediaImagePickerProps {
  label: string;
  helperText?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder: MediaBucketFolder;
  ownerId?: string;
  shape?: 'circle' | 'landscape' | 'square';
  fallbackIcon?: React.ReactNode;
  uploadLabel?: string;
  changeLabel?: string;
  onUploadingChange?: (uploading: boolean) => void;
  compact?: boolean;
  className?: string;
}

export function MediaImagePicker({
  label,
  helperText,
  value,
  onChange,
  folder,
  ownerId,
  shape = 'landscape',
  fallbackIcon,
  uploadLabel = 'Choisir une photo',
  changeLabel = 'Changer',
  onUploadingChange,
  compact = false,
  className = '',
}: MediaImagePickerProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const setBusy = (next: boolean) => {
    setUploading(next);
    onUploadingChange?.(next);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setBusy(true);
    void uploadMediaWithFallback(file, folder, { ownerId: ownerId || folder })
      .then((res) => {
        if (res.url) {
          onChange(res.url);
        } else {
          setError('Fichier trop volumineux pour le repli local. Vérifiez Supabase Storage.');
        }
      })
      .catch((err) => {
        setError(
          err instanceof Error
            ? err.message
            : 'Échec de l’envoi de l’image. Réessayez.'
        );
      })
      .finally(() => setBusy(false));
  };

  const previewClass =
    shape === 'circle'
      ? compact
        ? 'h-12 w-12 rounded-full'
        : 'h-14 w-14 rounded-full'
      : shape === 'square'
      ? compact
        ? 'h-12 w-12 rounded-2xl'
        : 'h-16 w-16 rounded-2xl'
      : compact
      ? 'h-14 w-24 rounded-xl'
      : 'h-16 w-28 rounded-2xl';

  return (
    <div
      className={`rounded-2xl border border-petrol-200/70 bg-petrol-50/60 p-3 dark:border-white/15 dark:bg-white/5 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        {value ? (
          <img
            src={value}
            alt={label}
            referrerPolicy="no-referrer"
            className={`${previewClass} shrink-0 object-cover ring-2 ring-apricot-400/80 bg-white`}
          />
        ) : (
          <div
            className={`${previewClass} shrink-0 flex items-center justify-center bg-petrol-800/90 text-apricot-400 dark:bg-petrol-900`}
          >
            {fallbackIcon || <ImagePlus className="h-5 w-5" />}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-petrol-900 dark:text-white leading-snug">
            {label}
          </p>
          {helperText && (
            <p className="text-[11px] text-petrol-600 dark:text-slate-300 mt-0.5 leading-snug">
              {helperText}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,.jfif,.jpg,.jpeg"
            onChange={handleFileChange}
            disabled={uploading}
            className="sr-only"
          />
          <label
            htmlFor={inputId}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-petrol-200 bg-white px-3.5 text-xs font-bold text-petrol-900 transition dark:border-white/15 dark:bg-petrol-900 dark:text-white ${
              uploading
                ? 'opacity-70 cursor-wait'
                : 'hover:bg-petrol-50 dark:hover:bg-petrol-800 cursor-pointer'
            }`}
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-apricot-600" />
            ) : (
              <Upload className="h-3.5 w-3.5 text-apricot-600" />
            )}
            <span>
              {uploading ? 'Envoi…' : value ? changeLabel : uploadLabel}
            </span>
          </label>

          {value && !uploading && (
            <button
              type="button"
              onClick={() => {
                setError('');
                onChange('');
              }}
              aria-label="Retirer l’image"
              title="Retirer l’image"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 transition cursor-pointer dark:border-rose-500/30 dark:bg-petrol-900 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="mt-2 rounded-xl bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </p>
      )}
    </div>
  );
}
