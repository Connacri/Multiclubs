import { useEffect, useMemo, useRef } from 'react';
import { Download, Sparkles, Trophy } from 'lucide-react';
import type { Member, PulseClubDatabase } from '../../types/pulseclub';
import { calculateAttendanceRate } from '../../utils/logic';

interface PrWrappedPanelProps {
  db: PulseClubDatabase;
  activeMember?: Member;
}

export function PrWrappedPanel({ db, activeMember }: PrWrappedPanelProps) {
  const me = activeMember || db.members[0];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stats = useMemo(() => {
    if (!me) return null;
    const attendanceCount = db.attendance.filter(
      (a) => a.memberId === me.id && a.status === 'present'
    ).length;
    const rate = calculateAttendanceRate(db.attendance, me.id);
    const loyalty = db.loyaltyPoints?.[me.id] || 0;
    const bestPr = (db.personalRecords || []).find((p) => p.memberId === me.id);
    const clubName = db.clubs.find((c) => c.id === me.clubId)?.name || 'PulseClub';
    return { attendanceCount, rate, loyalty, bestPr, clubName };
  }, [db, me]);

  useEffect(() => {
    if (!canvasRef.current || !me || !stats) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0D2B35');
    grad.addColorStop(0.55, '#14404E');
    grad.addColorStop(1, '#1E5B6D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle decorative circles
    ctx.fillStyle = 'rgba(245, 170, 70, 0.16)';
    ctx.beginPath();
    ctx.arc(w - 90, 100, 150, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.beginPath();
    ctx.arc(80, h - 80, 190, 0, Math.PI * 2);
    ctx.fill();

    // Header
    ctx.fillStyle = '#F5AA46';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('PULSECLUB · WRAPPED 2026', 44, 62);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText(me.fullName, 44, 122);

    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = '22px sans-serif';
    ctx.fillText(stats.clubName, 44, 158);

    // Metric boxes
    const cards = [
      { label: 'PRÉSENCES VALIDÉES', value: String(stats.attendanceCount) },
      { label: 'ASSIDUITÉ', value: `${stats.rate}%` },
      { label: 'POINTS FIDÉLITÉ', value: `${stats.loyalty} pts` },
    ];
    cards.forEach((c, i) => {
      const x = 44 + i * 240;
      const y = 205;
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(x, y, 218, 122);
      ctx.fillStyle = '#F5AA46';
      ctx.font = 'bold 38px monospace';
      ctx.fillText(c.value, x + 18, y + 66);
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(c.label, x + 18, y + 98);
    });

    // PR Highlight
    ctx.fillStyle = '#F5AA46';
    ctx.fillRect(44, 360, w - 88, 92);
    ctx.fillStyle = '#14404E';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('MEILLEUR RECORD PERSONNEL (PR)', 68, 394);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(
      stats.bestPr
        ? `${stats.bestPr.exercise} — ${stats.bestPr.value} ${stats.bestPr.unit}`
        : `Score performance : ${me.performanceScore}/100`,
      68,
      432
    );

    // Footer
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '16px sans-serif';
    ctx.fillText('Partagez vos progrès avec votre club PulseClub', 44, h - 28);
  }, [me, stats]);

  if (!me || !stats) return null;

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `pulseclub-wrapped-${me.memberCode.toLowerCase()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-bold text-[#14404E] flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#F5AA46]" />
            Votre carte « PR Wrapped » prête à partager
          </h3>
          <p className="text-xs text-slate-500">
            Générée localement en haute définition PNG, sans envoyer vos données à un tiers.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownload}
          className="btn-amber inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#F5AA46] px-5 text-xs font-extrabold text-[#14404E] hover:bg-[#e59a34] cursor-pointer"
        >
          <Download className="h-4 w-4" />
          Télécharger la carte PNG
        </button>
      </div>

      <div className="overflow-hidden rounded-[28px] border border-slate-200 shadow-lg bg-[#0D2B35]">
        <canvas
          ref={canvasRef}
          width={800}
          height={510}
          className="w-full h-auto block"
        />
      </div>

      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <Sparkles className="h-3.5 w-3.5 text-[#F5AA46]" />
        Astuce : ajoutez un nouveau record dans le Carnet d’entraînement pour actualiser automatiquement votre carte !
      </p>
    </div>
  );
}
