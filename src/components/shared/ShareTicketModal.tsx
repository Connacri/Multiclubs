import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Activity,
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  Share2,
  Sparkles,
  Tag,
} from 'lucide-react';
import { Modal, SafeImage } from './UiPrimitives';

export interface ShareTicketPayload {
  kindLabel: string;
  title: string;
  subtitle: string;
  metaLine?: string;
  badgeText?: string;
  promoCode?: string;
  code?: string;
  imageUrl?: string;
  shareUrl: string;
}

interface ShareTicketModalProps {
  ticket: ShareTicketPayload | null;
  onClose: () => void;
  onToast?: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

async function generateTicketBlob(
  ticket: ShareTicketPayload,
  qrDataUrl: string
): Promise<Blob | null> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Soft outer backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0B242C');
  bg.addColorStop(1, '#14404E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Warm ambient glow
  const glow = ctx.createRadialGradient(W * 0.85, H * 0.12, 40, W * 0.85, H * 0.12, 420);
  glow.addColorStop(0, 'rgba(245,170,70,0.32)');
  glow.addColorStop(1, 'rgba(245,170,70,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Ticket card body
  const cx = 72;
  const cy = 76;
  const cw = W - cx * 2;
  const ch = H - cy * 2;
  const tearY = 850;

  ctx.save();
  drawRoundedRect(ctx, cx, cy, cw, ch, 48);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.clip();

  // Upper petrol header band
  const hdr = ctx.createLinearGradient(cx, cy, cx + cw, cy + 440);
  hdr.addColorStop(0, '#14404E');
  hdr.addColorStop(1, '#1F5E72');
  ctx.fillStyle = hdr;
  ctx.fillRect(cx, cy, cw, 430);

  // Brand logo box
  drawRoundedRect(ctx, cx + 60, cy + 56, 72, 72, 20);
  ctx.fillStyle = '#F5AA46';
  ctx.fill();
  ctx.fillStyle = '#14404E';
  ctx.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('P', cx + 82, cy + 106);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 40px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('PulseClub', cx + 152, cy + 102);

  // Kind pill
  ctx.font = '700 24px "DM Sans", system-ui, sans-serif';
  const kindText = ticket.kindLabel.toUpperCase();
  const kindW = Math.min(460, ctx.measureText(kindText).width + 48);
  drawRoundedRect(ctx, cx + cw - 60 - kindW, cy + 68, kindW, 50, 25);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  ctx.fillStyle = '#F5AA46';
  ctx.fillText(kindText, cx + cw - 60 - kindW + 24, cy + 102);

  // Title inside upper band
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 50px "Plus Jakarta Sans", system-ui, sans-serif';
  const titleLines = wrapLines(ctx, ticket.title, cw - 120, 3);
  titleLines.forEach((ln, i) => {
    ctx.fillText(ln, cx + 60, cy + 220 + i * 62);
  });

  // Amber accent bar under header
  ctx.fillStyle = '#F5AA46';
  ctx.fillRect(cx, cy + 430, cw, 10);

  // White content section above tear line
  ctx.fillStyle = '#334155';
  ctx.font = '500 32px "DM Sans", system-ui, sans-serif';
  const subLines = wrapLines(ctx, ticket.subtitle, cw - 120, 4);
  subLines.forEach((ln, i) => {
    ctx.fillText(ln, cx + 60, cy + 506 + i * 44);
  });

  let infoY = cy + 506 + subLines.length * 44 + 28;
  if (ticket.metaLine) {
    ctx.fillStyle = '#14404E';
    ctx.font = '700 28px "DM Sans", system-ui, sans-serif';
    ctx.fillText(ticket.metaLine.slice(0, 56), cx + 60, infoY);
    infoY += 54;
  }

  // Highlight chips (badge / promo code)
  let chipX = cx + 60;
  if (ticket.badgeText) {
    ctx.font = '800 26px "DM Sans", system-ui, sans-serif';
    const bw = ctx.measureText(ticket.badgeText).width + 44;
    drawRoundedRect(ctx, chipX, infoY - 12, bw, 56, 28);
    ctx.fillStyle = '#FFF0DF';
    ctx.fill();
    ctx.fillStyle = '#9A5B0B';
    ctx.fillText(ticket.badgeText, chipX + 22, infoY + 26);
    chipX += bw + 18;
  }
  if (ticket.promoCode) {
    const pText = `CODE : ${ticket.promoCode}`;
    ctx.font = '800 26px "JetBrains Mono", monospace';
    const pw = ctx.measureText(pText).width + 44;
    drawRoundedRect(ctx, chipX, infoY - 12, pw, 56, 28);
    ctx.fillStyle = '#14404E';
    ctx.fill();
    ctx.fillStyle = '#F5AA46';
    ctx.fillText(pText, chipX + 22, infoY + 26);
  }

  // Perforated dashed tear line
  ctx.setLineDash([16, 14]);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx + 36, tearY);
  ctx.lineTo(cx + cw - 36, tearY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Lower stub: QR + strong download/register CTA
  const qrSize = 230;
  const qrX = cx + 60;
  const qrY = tearY + 72;
  drawRoundedRect(ctx, qrX - 16, qrY - 16, qrSize + 32, qrSize + 32, 28);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3;
  ctx.stroke();

  if (qrDataUrl) {
    const img = new Image();
    img.src = qrDataUrl;
    await new Promise<void>((res) => {
      img.onload = () => res();
      img.onerror = () => res();
    });
    ctx.drawImage(img, qrX, qrY, qrSize, qrSize);
  }

  const ctaX = qrX + qrSize + 54;
  const ctaW = cx + cw - 60 - ctaX;
  ctx.fillStyle = '#14404E';
  ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
  wrapLines(ctx, 'Scannez pour ouvrir l’app & vous inscrire', ctaW, 2).forEach((ln, i) => {
    ctx.fillText(ln, ctaX, qrY + 42 + i * 44);
  });

  ctx.fillStyle = '#475569';
  ctx.font = '500 24px "DM Sans", system-ui, sans-serif';
  wrapLines(
    ctx,
    'Téléchargez l’application ou visitez le site PulseClub pour voir tous les détails et réserver.',
    ctaW,
    3
  ).forEach((ln, i) => {
    ctx.fillText(ln, ctaX, qrY + 140 + i * 32);
  });

  if (ticket.code) {
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(ticket.code, ctaX, qrY + 250);
  }

  // Bottom bar inside ticket
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(cx, cy + ch - 68, cw, 68);
  ctx.fillStyle = '#14404E';
  ctx.font = '700 22px "DM Sans", system-ui, sans-serif';
  ctx.fillText('PulseClub · Multi-Clubs & Abonnements', cx + 60, cy + ch - 26);

  ctx.restore();

  // Semicircular side notches
  ctx.fillStyle = '#10323D';
  ctx.beginPath();
  ctx.arc(cx, tearY, 28, 0, Math.PI * 2);
  ctx.arc(cx + cw, tearY, 28, 0, Math.PI * 2);
  ctx.fill();

  return await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((blob) => resolve(blob), 'image/png', 0.95)
  );
}

export function ShareTicketModal({ ticket, onClose, onToast }: ShareTicketModalProps) {
  const [qrUrl, setQrUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!ticket) return;
    setCopied(false);
    QRCode.toDataURL(ticket.shareUrl, {
      width: 280,
      margin: 1,
      color: { dark: '#14404E', light: '#FFFFFF' },
    })
      .then((url) => setQrUrl(url))
      .catch(() => setQrUrl(''));
  }, [ticket]);

  if (!ticket) return null;

  const shareText = `${ticket.title} — ${ticket.subtitle}\nOuvrez PulseClub pour vous inscrire et voir tous les détails : ${ticket.shareUrl}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(ticket.shareUrl);
      setCopied(true);
      onToast?.('Lien du ticket copié !', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast?.('Impossible de copier automatiquement le lien.', 'error');
    }
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      const blob = await generateTicketBlob(ticket, qrUrl);
      if (!blob) throw new Error('PNG generation failed');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pulseclub-ticket-${(ticket.code || 'partage').toLowerCase()}.png`;
      a.click();
      URL.revokeObjectURL(url);
      onToast?.('Ticket PNG téléchargé !', 'success');
    } catch {
      onToast?.('Erreur lors de la création de l’image ticket.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const handleNativeShare = async () => {
    try {
      if (navigator.share) {
        const blob = await generateTicketBlob(ticket, qrUrl);
        if (blob) {
          const file = new File([blob], 'pulseclub-ticket.png', { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: ticket.title, text: shareText, files: [file] });
            return;
          }
        }
        await navigator.share({ title: ticket.title, text: shareText, url: ticket.shareUrl });
      } else {
        await handleCopyLink();
      }
    } catch {
      // User cancelled native share sheet
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  return (
    <Modal
      open={Boolean(ticket)}
      onClose={onClose}
      title="Aperçu ticket à partager"
      subtitle="Partagez cette carte avec vos contacts pour les inviter à télécharger l’app ou s’inscrire."
      maxWidth="max-w-xl"
    >
      <div className="space-y-5">
        {/* Live Boarding-Pass Ticket Preview */}
        <div className="mx-auto max-w-md rounded-[28px] overflow-hidden bg-white dark:bg-[#112831] shadow-[0_24px_60px_-20px_rgba(20,64,78,0.45)] border border-petrol-900/12 dark:border-white/15">
          {/* Upper ticket section */}
          <div className="relative bg-gradient-to-br from-petrol-900 via-petrol-800 to-petrol-700 p-5 text-white overflow-hidden">
            {ticket.imageUrl && (
              <div className="absolute inset-0 opacity-20">
                <SafeImage src={ticket.imageUrl} alt="" className="h-full w-full object-cover" />
              </div>
            )}
            <div className="relative z-10 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-apricot-500 text-petrol-950 shadow-sm">
                    <Activity className="h-4 w-4" />
                  </div>
                  <span className="font-display text-base font-extrabold tracking-tight">
                    PulseClub
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold text-apricot-300 border border-white/15">
                  <Sparkles className="h-3 w-3" />
                  <span>{ticket.kindLabel}</span>
                </span>
              </div>

              <h3 className="font-display text-xl font-extrabold leading-snug">
                {ticket.title}
              </h3>
            </div>
          </div>

          <div className="h-1.5 bg-apricot-500" />

          {/* Ticket body */}
          <div className="p-5 space-y-3">
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {ticket.subtitle}
            </p>
            {ticket.metaLine && (
              <p className="text-xs font-bold text-petrol-900 dark:text-apricot-300">
                {ticket.metaLine}
              </p>
            )}
            {(ticket.badgeText || ticket.promoCode) && (
              <div className="flex flex-wrap gap-2 pt-1">
                {ticket.badgeText && (
                  <span className="inline-flex items-center rounded-full bg-apricot-100 px-3 py-1 text-xs font-extrabold text-[#9A5B0B]">
                    {ticket.badgeText}
                  </span>
                )}
                {ticket.promoCode && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-petrol-800 px-3 py-1 text-xs font-bold text-apricot-300 font-mono">
                    <Tag className="h-3 w-3" />
                    <span>{ticket.promoCode}</span>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Perforated tear divider with side notches */}
          <div className="relative flex items-center py-1">
            <span className="absolute -start-3 h-6 w-6 rounded-full bg-[#F4F7F8] dark:bg-[#0B1C22] border border-petrol-900/10 dark:border-white/15" />
            <div className="w-full border-t-2 border-dashed border-slate-200 dark:border-white/15 mx-4" />
            <span className="absolute -end-3 h-6 w-6 rounded-full bg-[#F4F7F8] dark:bg-[#0B1C22] border border-petrol-900/10 dark:border-white/15" />
          </div>

          {/* Lower stub with QR & install/register CTA */}
          <div className="p-5 bg-slate-50/80 dark:bg-white/5 flex items-center gap-4">
            <div className="h-24 w-24 shrink-0 rounded-2xl bg-white p-1.5 shadow-sm border border-slate-200 flex items-center justify-center">
              {qrUrl ? (
                <img referrerPolicy="no-referrer" src={qrUrl} alt="QR Code PulseClub" className="h-full w-full rounded-lg" />
              ) : (
                <div className="h-6 w-6 rounded-full border-2 border-apricot-500 border-t-transparent animate-spin" />
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <p className="font-display text-sm font-extrabold text-petrol-950 dark:text-white leading-snug">
                Scannez pour télécharger l’app &amp; vous inscrire
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-300 leading-relaxed">
                Accédez au site PulseClub pour voir tous les détails et réserver votre place.
              </p>
              {ticket.code && (
                <p className="font-mono text-[11px] font-bold text-slate-400 pt-0.5 truncate">
                  {ticket.code}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Share Action Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadPng()}
            className="btn-amber min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-2xl bg-apricot-500 px-3 text-xs font-extrabold text-petrol-950 hover:bg-apricot-400 disabled:opacity-60 cursor-pointer"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>{downloading ? 'Création…' : 'Ticket PNG'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-2xl bg-petrol-800 px-3 text-xs font-bold text-white hover:bg-petrol-700 cursor-pointer"
          >
            <Share2 className="h-4 w-4 shrink-0" />
            <span>Partager</span>
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 transition"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-2xl border border-petrol-200 bg-white px-3 text-xs font-bold text-petrol-900 hover:bg-petrol-50 dark:border-white/15 dark:bg-white/5 dark:text-white cursor-pointer"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600 shrink-0" /> : <Copy className="h-4 w-4 shrink-0" />}
            <span>{copied ? 'Copié' : 'Copier lien'}</span>
          </button>
        </div>

        <p className="text-center text-[11px] text-slate-500 dark:text-slate-400 inline-flex items-center justify-center gap-1 w-full">
          <ExternalLink className="h-3 w-3 shrink-0" />
          <span className="truncate font-mono">{ticket.shareUrl}</span>
        </p>
      </div>
    </Modal>
  );
}
