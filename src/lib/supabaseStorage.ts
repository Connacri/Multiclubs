import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type MediaBucketFolder =
  | 'clubs'
  | 'ads'
  | 'avatars'
  | 'enrollments'
  | 'coaches'
  | 'verification';

export interface UploadedMediaResult {
  url: string;
  path?: string;
  storage: 'supabase' | 'local_fallback';
}

const DEFAULT_BUCKET = 'pulseclub-media';
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/jfif',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/avif',
]);
const ALLOWED_DOC_MIME_TYPES = new Set([
  ...ALLOWED_IMAGE_MIME_TYPES,
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.oasis.opendocument.text',
  'application/vnd.oasis.opendocument.spreadsheet',
  'text/plain',
  'text/csv',
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_DOC_BYTES = 10 * 1024 * 1024;
const MAX_FALLBACK_DATA_URL_BYTES = 350 * 1024;

let cachedClient: SupabaseClient | null = null;

function readEnv(key: string): string {
  try {
    const val = (import.meta.env as Record<string, string | undefined>)?.[key];
    return typeof val === 'string' ? val.trim() : '';
  } catch {
    return '';
  }
}

export function getSupabaseBucketName(): string {
  const configured = readEnv('VITE_SUPABASE_STORAGE_BUCKET');
  return configured && /^[a-zA-Z0-9._-]+$/.test(configured)
    ? configured
    : DEFAULT_BUCKET;
}

export function isSupabaseStorageConfigured(): boolean {
  const url = readEnv('VITE_SUPABASE_URL');
  const anonKey = readEnv('VITE_SUPABASE_ANON_KEY');
  return Boolean(url && /^https?:\/\//i.test(url) && anonKey);
}

function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseStorageConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      readEnv('VITE_SUPABASE_URL'),
      readEnv('VITE_SUPABASE_ANON_KEY'),
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }
  return cachedClient;
}

function sanitizeSegment(input?: string): string {
  const cleaned = (input || 'shared')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'shared';
}

function getFileExtension(file: File): string {
  const fromName = file.name.split('.').pop()?.toLowerCase() || '';
  if (/^[a-z0-9]{2,5}$/.test(fromName)) return fromName;
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  if (file.type === 'image/gif') return 'gif';
  if (file.type === 'application/pdf') return 'pdf';
  return 'jpg';
}

function randomSuffix(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  }
  return Math.random().toString(36).slice(2, 14);
}

function validateFile(file: File, allowPdf: boolean): string | null {
  const mime = (file.type || '').toLowerCase();
  const isJpgExt = /\.(jpe?g|jfif|png|webp|gif|bmp|avif)$/i.test(file.name);
  const isDocExt = /\.(pdf|docx?|xlsx?|odt|ods|rtf|txt|csv)$/i.test(file.name);
  const allowed = allowPdf ? ALLOWED_DOC_MIME_TYPES : ALLOWED_IMAGE_MIME_TYPES;

  if (!allowed.has(mime) && !(isJpgExt || (allowPdf && isDocExt))) {
    return allowPdf
      ? 'Format non pris en charge. Utilisez image, PDF, Word, Excel, TXT ou CSV.'
      : 'Format non pris en charge. Utilisez JPG, PNG, WebP ou GIF.';
  }

  const maxBytes = allowPdf && !isJpgExt ? MAX_DOC_BYTES : MAX_IMAGE_BYTES;
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return `Fichier trop volumineux (max ${mb} Mo).`;
  }

  return null;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Lecture du fichier impossible.'));
    };
    reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads an image or verification document to the configured Supabase Storage bucket.
 * Throws a clear French error when validation fails or Supabase returns an error.
 */
export async function uploadFileToSupabaseBucket(
  file: File,
  folder: MediaBucketFolder,
  options?: { ownerId?: string; allowPdf?: boolean }
): Promise<UploadedMediaResult> {
  const allowPdf = Boolean(options?.allowPdf);
  const validationError = validateFile(file, allowPdf);
  if (validationError) {
    throw new Error(validationError);
  }

  const client = getSupabaseClient();
  if (!client) {
    throw new Error(
      'Supabase Storage non configuré (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).'
    );
  }

  const bucket = getSupabaseBucketName();
  const ownerSegment = sanitizeSegment(options?.ownerId);
  const ext = getFileExtension(file);
  const objectPath = `${folder}/${ownerSegment}/${Date.now()}-${randomSuffix()}.${ext}`;

  const { error: uploadError } = await client.storage
    .from(bucket)
    .upload(objectPath, file, {
      cacheControl: '3600',
      contentType: file.type || undefined,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(
      `Échec de l’envoi vers Supabase (${bucket}) : ${uploadError.message}`
    );
  }

  const { data } = client.storage.from(bucket).getPublicUrl(objectPath);
  if (!data?.publicUrl) {
    throw new Error('URL publique Supabase introuvable après l’envoi.');
  }

  return {
    url: data.publicUrl,
    path: objectPath,
    storage: 'supabase',
  };
}

/**
 * Uploads media to Supabase Storage when configured.
 * If Supabase env vars are missing, falls back to a bounded inline data URL so
 * the UI keeps working smoothly without losing the user's file selection.
 */
export async function uploadMediaWithFallback(
  file: File,
  folder: MediaBucketFolder,
  options?: { ownerId?: string; allowPdf?: boolean; maxFallbackBytes?: number }
): Promise<UploadedMediaResult> {
  const allowPdf = Boolean(options?.allowPdf);
  const validationError = validateFile(file, allowPdf);
  if (validationError) {
    throw new Error(validationError);
  }

  if (isSupabaseStorageConfigured()) {
    return uploadFileToSupabaseBucket(file, folder, options);
  }

  const fallbackCap = options?.maxFallbackBytes ?? MAX_FALLBACK_DATA_URL_BYTES;
  if (file.size <= fallbackCap) {
    const dataUrl = await readAsDataUrl(file);
    return { url: dataUrl, storage: 'local_fallback' };
  }

  return { url: '', storage: 'local_fallback' };
}

export function isSafeHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}
