import React, { useEffect, useId, useRef, useState } from 'react';
import { Camera, Check, ImagePlus, Link2, Loader2, Trash2, Upload } from 'lucide-react';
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
  showUrlInput?: boolean;
  urlLabel?: string;
  urlPlaceholder?: string;
}

function isValidImageUrlInput(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.length > 500) return false;
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/');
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
  showUrlInput = false,
  urlLabel = 'URL de photo de profil (https://…)',
  urlPlaceholder = 'https://exemple.com/photo.jpg',
}: MediaImagePickerProps) {
  const inputId = useId();
  const urlInputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [usedLocalFallback, setUsedLocalFallback] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState(() =>
    value && !value.startsWith('data:') ? value : ''
  );

  useEffect(() => {
    setUrlDraft(value && !value.startsWith('data:') ? value : '');
  }, [value]);

  const setBusy = (next: boolean) => {
    setUploading(next);
    onUploadingChange?.(next);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setUsedLocalFallback(false);
    setBusy(true);
    void uploadMediaWithFallback(file, folder, { ownerId: ownerId || folder })
      .then((res) => {
        if (res.url) {
          setUsedLocalFallback(res.storage === 'local_fallback' && res.url.startsWith('data:'));
          onChange(res.url);
        } else {
          setError('Fichier trop volumineux pour le repli local. Utilisez une URL https:// ou configurez Supabase Storage.');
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

  const handleApplyUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      setError('');
      setUsedLocalFallback(false);
      onChange('');
      return;
    }
    if (!isValidImageUrlInput(trimmed)) {
      setError('Veuillez saisir une URL valide commençant par https:// (max 500 caractères).');
      return;
    }
    setError('');
    setUsedLocalFallback(false);
    onChange(trimmed);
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
        <label
          htmlFor={inputId}
          title={uploading ? 'Envoi en cours…' : 'Cliquer pour choisir une image'}
          className={`group relative shrink-0 ${uploading ? 'cursor-wait' : 'cursor-pointer'}`}
        >
          {value ? (
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              className={`${previewClass} object-cover ring-2 ring-apricot-400/80 bg-white`}
            />
          ) : (
            <div
              className={`${previewClass} flex items-center justify-center bg-petrol-800/90 text-apricot-400 dark:bg-petrol-900`}
            >
              {fallbackIcon || <ImagePlus className="h-5 w-5" />}
            </div>
          )}
          <span
            aria-hidden="true"
            className={`absolute inset-0 flex items-center justify-center bg-petrol-950/45 text-white opacity-0 transition-opacity group-hover:opacity-100 ${
              shape === 'circle' ? 'rounded-full' : shape === 'square' ? 'rounded-2xl' : compact ? 'rounded-xl' : 'rounded-2xl'
            }`}
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Camera className="h-4 w-4" />
            )}
          </span>
        </label>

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

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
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

          {showUrlInput && (
            <button
              type="button"
              onClick={() => setUrlOpen((v) => !v)}
              aria-expanded={urlOpen}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition cursor-pointer ${
                urlOpen
                  ? 'border-petrol-800 bg-petrol-800 text-white dark:border-apricot-400 dark:bg-apricot-500 dark:text-petrol-950'
                  : 'border-petrol-200 bg-white text-petrol-800 hover:bg-petrol-50 dark:border-white/15 dark:bg-petrol-900 dark:text-slate-200'
              }`}
              title={urlLabel}
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>URL</span>
            </button>
          )}

          {value && !uploading && (
            <button
              type="button"
              onClick={() => {
                setError('');
                setUsedLocalFallback(false);
                setUrlDraft('');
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

      {showUrlInput && urlOpen && (
        <div className="mt-3 pt-2.5 border-t border-petrol-200/60 dark:border-white/10 space-y-1.5">
          <label
            htmlFor={urlInputId}
            className="block text-[11px] font-semibold text-petrol-800 dark:text-slate-200"
          >
            {urlLabel}
          </label>
          <div className="flex items-center gap-2">
            <input
              id={urlInputId}
              type="url"
              value={urlDraft}
              onChange={(e) => {
                const next = e.target.value;
                setUrlDraft(next);
                setError('');
                if (next.trim() === '' || /^https?:\/\/.+/i.test(next.trim())) {
                  setUsedLocalFallback(false);
                  onChange(next.trim());
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleApplyUrl();
                }
              }}
              placeholder={urlPlaceholder}
              className="field-input flex-1 text-xs py-2"
            />
            <button
              type="button"
              onClick={handleApplyUrl}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-petrol-800 px-3 text-xs font-bold text-white hover:bg-petrol-700 cursor-pointer dark:bg-apricot-500 dark:text-petrol-950"
            >
              <Check className="h-3.5 w-3.5" />
              <span>OK</span>
            </button>
          </div>
        </div>
      )}

      {usedLocalFallback && showUrlInput && (
        <p className="mt-2 rounded-xl bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          Aperçu enregistré localement (Supabase Storage non configuré). Pour synchroniser sur le Cloud, utilisez une URL https://….
        </p>
      )}

      {error && (
        <p className="mt-2 rounded-xl bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
          {error}
        </p>
      )}
    </div>
  );
}
