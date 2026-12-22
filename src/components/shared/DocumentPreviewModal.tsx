import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  File,
  FileSpreadsheet,
  FileText,
  Maximize2,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { formatDateShort } from '../../utils/logic';
import { Modal } from './UiPrimitives';

export interface DocumentPreviewItem {
  label: string;
  fileName: string;
  url?: string;
  mimeType?: string;
  fileSizeKb?: number;
  uploadedAt?: string;
  kind?: string;
}

export type PreviewableDocKind = 'image' | 'pdf' | 'text' | 'spreadsheet' | 'word' | 'other';

export function getFileExtension(fileName?: string, mimeType?: string): string {
  const fromName = (fileName || '').split('.').pop()?.toLowerCase().trim() || '';
  if (fromName && /^[a-z0-9]{1,6}$/.test(fromName) && (fileName || '').includes('.')) {
    return fromName;
  }
  const m = (mimeType || '').toLowerCase();
  if (m.includes('pdf')) return 'pdf';
  if (m.includes('png')) return 'png';
  if (m.includes('webp')) return 'webp';
  if (m.includes('gif')) return 'gif';
  if (m.includes('jpeg') || m.includes('jpg') || m.includes('jfif')) return 'jpg';
  if (m.includes('csv')) return 'csv';
  if (m.includes('plain')) return 'txt';
  if (m.includes('spreadsheet') || m.includes('excel')) return 'xlsx';
  if (m.includes('wordprocessing') || m.includes('msword')) return 'docx';
  return 'doc';
}

export function detectDocumentKind(doc: DocumentPreviewItem): PreviewableDocKind {
  const mime = (doc.mimeType || '').toLowerCase();
  const url = (doc.url || '').trim().toLowerCase();
  const ext = getFileExtension(doc.fileName, doc.mimeType);

  if (
    mime.startsWith('image/') ||
    url.startsWith('data:image/') ||
    ['jpg', 'jpeg', 'jfif', 'png', 'webp', 'gif', 'bmp', 'avif'].includes(ext)
  ) {
    return 'image';
  }
  if (
    mime === 'application/pdf' ||
    url.startsWith('data:application/pdf') ||
    ext === 'pdf'
  ) {
    return 'pdf';
  }
  if (
    mime.startsWith('text/') ||
    url.startsWith('data:text/') ||
    ['txt', 'csv', 'log', 'md', 'json'].includes(ext)
  ) {
    return 'text';
  }
  if (
    mime.includes('spreadsheet') ||
    mime.includes('excel') ||
    ['xls', 'xlsx', 'ods'].includes(ext)
  ) {
    return 'spreadsheet';
  }
  if (
    mime.includes('word') ||
    mime.includes('opendocument.text') ||
    ['doc', 'docx', 'odt', 'rtf'].includes(ext)
  ) {
    return 'word';
  }
  return 'other';
}

export function isSafePreviewUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^data:image\/(jpeg|jpg|jfif|png|webp|gif|bmp|avif);base64,/i.test(trimmed)) return true;
  if (/^data:application\/pdf;base64,/i.test(trimmed)) return true;
  if (/^data:text\/(plain|csv);base64,/i.test(trimmed)) return true;
  if (/^data:application\/(msword|vnd\.openxmlformats-officedocument\.|vnd\.ms-excel|vnd\.oasis\.opendocument|octet-stream)/i.test(trimmed)) {
    return true;
  }
  return false;
}

function dataUrlToBlobUrl(dataUrl: string, fallbackMime: string): string | null {
  try {
    const match = /^data:([^;,]+)?(?:;base64)?,(.*)$/s.exec(dataUrl);
    if (!match) return null;
    const mime = match[1] || fallbackMime;
    const base64 = match[2];
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
    return URL.createObjectURL(new Blob([bytes], { type: mime }));
  } catch {
    return null;
  }
}

function decodeTextDataUrl(dataUrl: string): string | null {
  try {
    const match = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl);
    if (!match) return null;
    const isB64 = Boolean(match[2]);
    const payload = match[3];
    if (!isB64) return decodeURIComponent(payload);
    const binary = atob(payload);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  } catch {
    return null;
  }
}

export function DocumentThumbnailCard({
  doc,
  onInspect,
  compact = false,
}: {
  doc: DocumentPreviewItem;
  onInspect: () => void;
  compact?: boolean;
}) {
  const kind = detectDocumentKind(doc);
  const ext = getFileExtension(doc.fileName, doc.mimeType).toUpperCase();
  const safeUrl = isSafePreviewUrl(doc.url) ? doc.url! : undefined;

  const Icon =
    kind === 'pdf'
      ? FileText
      : kind === 'spreadsheet'
      ? FileSpreadsheet
      : kind === 'word' || kind === 'text'
      ? FileText
      : File;

  const badgeClass =
    kind === 'pdf'
      ? 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-500/30'
      : kind === 'image'
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-500/30'
      : kind === 'spreadsheet'
      ? 'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-950/50 dark:text-teal-200 dark:border-teal-500/30'
      : 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-500/30';

  if (compact) {
    return (
      <button
        type="button"
        onClick={onInspect}
        className="group inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white pl-1.5 pr-2.5 py-1 text-left text-[11px] font-semibold text-petrol-950 hover:border-apricot-400 hover:bg-apricot-50/50 transition cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:border-apricot-400/50"
      >
        {kind === 'image' && safeUrl ? (
          <img
            src={safeUrl}
            alt={doc.label}
            className="h-7 w-9 rounded-lg object-cover border border-slate-200 dark:border-white/10"
          />
        ) : (
          <span
            className={`flex h-7 w-9 items-center justify-center rounded-lg border text-[9px] font-extrabold ${badgeClass}`}
          >
            {ext}
          </span>
        )}
        <span className="max-w-[140px] truncate">{doc.label}</span>
        <Eye className="h-3.5 w-3.5 text-slate-400 group-hover:text-apricot-600 shrink-0" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onInspect}
      className="group relative flex w-[132px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition hover:border-apricot-400 hover:shadow-md cursor-pointer dark:border-white/12 dark:bg-petrol-950/60 dark:hover:border-apricot-400/50"
    >
      <div className="relative flex h-[76px] w-full items-center justify-center overflow-hidden bg-slate-100 dark:bg-white/5">
        {kind === 'image' && safeUrl ? (
          <img
            src={safeUrl}
            alt={doc.label}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-1">
            <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${badgeClass}`}>
              <Icon className="h-4 w-4" />
            </span>
            <span className="text-[10px] font-extrabold tracking-wide text-slate-600 dark:text-slate-300">
              {ext}
            </span>
          </div>
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-petrol-950/0 opacity-0 transition group-hover:bg-petrol-950/40 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold text-petrol-950 shadow">
            <Maximize2 className="h-3 w-3" />
            Inspecter
          </span>
        </span>
        {!safeUrl && (
          <span className="absolute bottom-1 right-1 rounded-md bg-amber-500/90 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
            Info seule
          </span>
        )}
      </div>
      <div className="space-y-0.5 p-2">
        <p className="truncate text-[10px] font-extrabold text-petrol-950 dark:text-white">
          {doc.label}
        </p>
        <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
          {doc.fileName}
          {doc.fileSizeKb ? ` · ${doc.fileSizeKb} Ko` : ''}
        </p>
      </div>
    </button>
  );
}

export function DocumentPreviewModal({
  open,
  items,
  initialIndex = 0,
  onClose,
}: {
  open: boolean;
  items: DocumentPreviewItem[];
  initialIndex?: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [textLoading, setTextLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setIndex(Math.min(Math.max(0, initialIndex), Math.max(0, items.length - 1)));
      setZoom(1);
      setRotation(0);
    }
  }, [open, initialIndex, items.length]);

  const current = items[index];
  const docKind = useMemo(() => (current ? detectDocumentKind(current) : 'other'), [current]);
  const ext = useMemo(
    () => (current ? getFileExtension(current.fileName, current.mimeType).toUpperCase() : ''),
    [current]
  );
  const safeUrl = current && isSafePreviewUrl(current.url) ? current.url!.trim() : undefined;

  // Convert inline PDF data URLs to Blob URLs so Chromium renders them cleanly inside iframe
  const pdfBlobUrl = useMemo(() => {
    if (!open || docKind !== 'pdf' || !safeUrl) return null;
    if (safeUrl.startsWith('data:')) {
      return dataUrlToBlobUrl(safeUrl, 'application/pdf');
    }
    return safeUrl;
  }, [open, docKind, safeUrl]);

  useEffect(() => {
    return () => {
      if (pdfBlobUrl && pdfBlobUrl.startsWith('blob:')) {
        URL.revokeObjectURL(pdfBlobUrl);
      }
    };
  }, [pdfBlobUrl]);

  // Inline text / CSV preview
  useEffect(() => {
    if (!open || docKind !== 'text' || !safeUrl) {
      setTextContent(null);
      return;
    }
    if (safeUrl.startsWith('data:')) {
      setTextContent(decodeTextDataUrl(safeUrl));
      return;
    }
    let cancelled = false;
    setTextLoading(true);
    fetch(safeUrl)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('HTTP'))))
      .then((txt) => {
        if (!cancelled) setTextContent(txt.slice(0, 50_000));
      })
      .catch(() => {
        if (!cancelled) setTextContent(null);
      })
      .finally(() => {
        if (!cancelled) setTextLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, docKind, safeUrl]);

  const handleSelectIndex = (nextIdx: number) => {
    setIndex(nextIdx);
    setZoom(1);
    setRotation(0);
  };

  if (!current) return null;

  const hasMultiple = items.length > 1;
  const zoomPercent = Math.round(zoom * 100);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={current.label}
      subtitle={`${current.fileName}${current.fileSizeKb ? ` · ${current.fileSizeKb} Ko` : ''}${current.uploadedAt ? ` · Reçu le ${formatDateShort(current.uploadedAt)}` : ''}`}
      maxWidth="max-w-5xl"
    >
      <div className="space-y-3">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-white/10 dark:bg-white/5">
          <div className="flex flex-wrap items-center gap-1.5">
            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={() => handleSelectIndex((index - 1 + items.length) % items.length)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                  title="Document précédent"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-2 text-xs font-bold text-petrol-950 dark:text-white tabular-nums">
                  {index + 1} / {items.length}
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectIndex((index + 1) % items.length)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                  title="Document suivant"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
            <span className="rounded-full bg-petrol-900 px-2.5 py-0.5 text-[10px] font-extrabold text-white dark:bg-apricot-500 dark:text-petrol-950">
              {ext}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {docKind === 'image' && safeUrl && (
              <>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                  title="Dézoomer"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setRotation(0);
                  }}
                  className="inline-flex h-8 min-w-[54px] items-center justify-center rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer tabular-nums dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                  title="Réinitialiser zoom et rotation"
                >
                  {zoomPercent}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(4, Number((z + 0.25).toFixed(2))))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                  title="Zoomer"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r - 90) % 360)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                  title="Pivoter à gauche (90°)"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
                  title="Pivoter à droite (90°)"
                >
                  <RotateCw className="h-4 w-4" />
                </button>
              </>
            )}

            {safeUrl && (
              <a
                href={pdfBlobUrl || safeUrl}
                download={current.fileName || `document.${ext.toLowerCase()}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Télécharger</span>
              </a>
            )}
          </div>
        </div>

        {/* Viewer Surface (100% inside modal — never opens external browser) */}
        <div className="relative overflow-auto rounded-2xl border border-slate-200 bg-slate-900/5 dark:border-white/10 dark:bg-black/40 min-h-[340px] max-h-[70vh] flex items-center justify-center">
          {!safeUrl ? (
            <div className="p-8 text-center space-y-2 max-w-md">
              <File className="mx-auto h-10 w-10 text-amber-500" />
              <p className="text-sm font-bold text-petrol-950 dark:text-white">
                Aperçu non disponible pour ce fichier
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Les métadonnées du fichier <strong>{current.fileName}</strong> ({ext}
                {current.fileSizeKb ? `, ${current.fileSizeKb} Ko` : ''}) sont bien enregistrées, mais son contenu binaire n’a pas pu être embarqué dans cette fiche.
              </p>
            </div>
          ) : docKind === 'image' ? (
            <div className="flex min-h-[360px] w-full items-center justify-center overflow-auto p-4">
              <img
                src={safeUrl}
                alt={current.label}
                onClick={() => setZoom((z) => (z >= 2 ? 1 : Number((z + 0.5).toFixed(2))))}
                style={{
                  transform: `scale(${zoom}) rotate(${rotation}deg)`,
                  transformOrigin: 'center center',
                }}
                className="max-h-[62vh] max-w-full rounded-lg object-contain transition-transform duration-150 cursor-zoom-in select-none"
                draggable={false}
              />
            </div>
          ) : docKind === 'pdf' && pdfBlobUrl ? (
            <iframe
              title={current.label}
              src={pdfBlobUrl}
              className="h-[68vh] w-full border-0 bg-white"
            />
          ) : docKind === 'text' ? (
            <div className="w-full p-4">
              {textLoading ? (
                <p className="text-center text-xs text-slate-500 py-10">Chargement du contenu…</p>
              ) : textContent !== null ? (
                <pre className="whitespace-pre-wrap break-words rounded-xl bg-white p-4 font-mono text-xs text-slate-800 shadow-inner dark:bg-petrol-950 dark:text-slate-100">
                  {textContent}
                </pre>
              ) : (
                <p className="text-center text-xs text-slate-500 py-10">
                  Aperçu texte indisponible. Utilisez « Télécharger » pour consulter le fichier.
                </p>
              )}
            </div>
          ) : (
            <div className="p-8 text-center space-y-3 max-w-md">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-200">
                {docKind === 'spreadsheet' ? (
                  <FileSpreadsheet className="h-7 w-7" />
                ) : (
                  <FileText className="h-7 w-7" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-extrabold text-petrol-950 dark:text-white">
                  Document {ext} prêt à être téléchargé
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {current.fileName}
                  {current.mimeType ? ` · ${current.mimeType}` : ''}
                  {current.fileSizeKb ? ` · ${current.fileSizeKb} Ko` : ''}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Le navigateur ne rend pas nativement le format {ext} en aperçu direct. Vous pouvez l’enregistrer via le bouton ci-dessous.
                </p>
              </div>
              <a
                href={safeUrl}
                download={current.fileName}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-petrol-900 px-5 text-xs font-extrabold text-white hover:bg-petrol-800 dark:bg-apricot-500 dark:text-petrol-950"
              >
                <Download className="h-4 w-4" />
                Télécharger ({ext})
              </a>
            </div>
          )}
        </div>

        {/* Multi-document strip */}
        {hasMultiple && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {items.map((item, idx) => (
              <button
                key={`${item.fileName}-${idx}`}
                type="button"
                onClick={() => handleSelectIndex(idx)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                  idx === index
                    ? 'bg-petrol-900 text-white dark:bg-apricot-500 dark:text-petrol-950'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200'
                }`}
              >
                {idx + 1}. {item.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-amber min-h-[38px] rounded-full bg-apricot-500 px-5 text-xs font-extrabold text-petrol-950 cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </Modal>
  );
}
