import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { applyToStage, archiveStage, decideApplication, publishStage, type ClubStage, type StageApplication } from '../../lib/clubExchange';

const FIELD = 'min-h-[38px] rounded-lg border border-slate-200 bg-white px-2 text-sm dark:border-slate-700 dark:bg-slate-900';
const BUTTON = 'min-h-[38px] rounded-lg bg-petrol-800 px-3 text-sm text-white disabled:opacity-40';
const STATUS = { en_attente: 'en attente', acceptee: 'acceptée', refusee: 'refusée' } as const;
const EMPTY = { title: '', discipline: '', format: 'stage' as const, date: '', startTime: '09:00', endTime: '12:00', priceDzd: 0, capacity: 20, description: '' };

export function ClubStagesPanel({
  user,
  applicantName,
  club,
  disciplines,
  today,
  stages,
  applications,
  failed,
  onToast,
}: {
  user: User | null;
  applicantName: string;
  /** Renseigné uniquement pour un club approuvé, seul autorisé à publier. */
  club?: { id: string; name: string };
  disciplines: string[];
  today: string;
  stages: ClubStage[];
  applications: StageApplication[];
  failed: boolean;
  onToast: (message: string, tone?: 'error') => void;
}) {
  const [form, setForm] = useState<Omit<ClubStage, 'id' | 'clubId' | 'clubName' | 'creatorUid' | 'status' | 'createdAt'>>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  if (!user?.emailVerified) {
    return <p className="text-sm text-slate-500">Connectez-vous avec un e-mail vérifié pour voir les stages des clubs.</p>;
  }
  const run = (job: Promise<unknown>, done: string, onSuccess?: () => void) => {
    setBusy(true);
    void job
      .then(
        () => {
          onSuccess?.();
          onToast(done);
        },
        () => onToast('Envoi refusé ou hors ligne. Vérifiez la connexion et les droits.', 'error')
      )
      .finally(() => setBusy(false));
  };
  const ready = form.title.trim() && form.discipline.trim() && form.date >= today && form.endTime > form.startTime;
  const upcoming = stages
    .filter((s) => s.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <section className="mb-5 space-y-4 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
      <h2 className="text-sm font-semibold">Stages et masterclass des clubs</h2>
      {failed && <p className="text-sm text-red-600">Synchronisation indisponible. Vérifiez que les règles Firestore sont déployées.</p>}

      {club && (
        <details>
          <summary className="cursor-pointer text-sm font-medium">Publier un stage</summary>
          <div className="mt-2 flex flex-wrap gap-2">
            <input className={FIELD} aria-label="Titre" placeholder="Titre" value={form.title} onChange={(e) => set({ title: e.target.value })} />
            <input className={FIELD} aria-label="Discipline" placeholder="Discipline" list="stage-disciplines" value={form.discipline} onChange={(e) => set({ discipline: e.target.value })} />
            <datalist id="stage-disciplines">{disciplines.map((d) => <option key={d} value={d} />)}</datalist>
            <select className={FIELD} aria-label="Format" value={form.format} onChange={(e) => set({ format: e.target.value as ClubStage['format'] })}>
              <option value="stage">Stage</option>
              <option value="masterclass">Masterclass</option>
            </select>
            <input className={FIELD} type="date" aria-label="Date" value={form.date} onChange={(e) => set({ date: e.target.value })} />
            <input className={FIELD} type="time" aria-label="Début" value={form.startTime} onChange={(e) => set({ startTime: e.target.value })} />
            <input className={FIELD} type="time" aria-label="Fin" value={form.endTime} onChange={(e) => set({ endTime: e.target.value })} />
            <label className="text-sm">Prix (DZD) <input className={`${FIELD} w-24`} type="number" min={0} value={form.priceDzd} onChange={(e) => set({ priceDzd: Math.max(0, Number(e.target.value) || 0) })} /></label>
            <label className="text-sm">Places <input className={`${FIELD} w-20`} type="number" min={1} value={form.capacity} onChange={(e) => set({ capacity: Math.max(1, Number(e.target.value) || 1) })} /></label>
            <textarea className={`${FIELD} w-full`} aria-label="Description" placeholder="Description" value={form.description} onChange={(e) => set({ description: e.target.value })} />
            <button
              type="button"
              className={BUTTON}
              disabled={!ready || busy}
              onClick={() => run(publishStage(user, { ...form, clubId: club.id, clubName: club.name }), 'Stage publié.', () => setForm(EMPTY))}
            >
              Publier
            </button>
          </div>
        </details>
      )}

      {upcoming.length === 0 && (
        <p className="text-sm text-slate-500">Aucun stage ou masterclass à venir pour le moment.</p>
      )}

      {upcoming.map((s) => {
        const mine = s.creatorUid === user.uid;
        const received = applications.filter((a) => a.stageId === s.id && mine);
        const sent = applications.find((a) => a.stageId === s.id && a.applicantUid === user.uid);
        const note = notes[s.id] || '';
        return (
          <article key={s.id} className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
            <p className="text-sm font-medium">{s.title} · {s.clubName}</p>
            <p className="text-xs text-slate-500">{s.discipline} · {s.date} {s.startTime}–{s.endTime} · {s.priceDzd} DZD · {s.capacity} places</p>
            {s.description && <p className="text-xs">{s.description}</p>}
            {mine ? (
              <>
                {received.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center gap-2 text-sm">
                    <span>{a.applicantName} · {STATUS[a.status]}</span>
                    {a.message && <span className="text-xs text-slate-500">{a.message}</span>}
                    {a.status === 'en_attente' && (
                      <>
                        <button type="button" className={BUTTON} disabled={busy || received.filter((x) => x.status === 'acceptee').length >= s.capacity} onClick={() => run(decideApplication(a.id, 'acceptee'), 'Candidature acceptée.')}>Accepter</button>
                        <button type="button" className="text-sm underline disabled:opacity-40" disabled={busy} onClick={() => run(decideApplication(a.id, 'refusee'), 'Candidature refusée.')}>Refuser</button>
                      </>
                    )}
                  </div>
                ))}
                <button type="button" className="text-xs underline disabled:opacity-40" disabled={busy} onClick={() => run(archiveStage(s.id), 'Stage retiré.')}>Retirer ce stage</button>
              </>
            ) : sent ? (
              <p className="text-xs">Votre candidature : {STATUS[sent.status]}</p>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  className={`${FIELD} min-w-[180px] flex-1`}
                  aria-label={`Message pour ${s.title}`}
                  placeholder="Message optionnel (max 600 car.)"
                  maxLength={600}
                  value={note}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [s.id]: e.target.value }))}
                />
                <button
                  type="button"
                  className={BUTTON}
                  disabled={busy}
                  onClick={() => run(applyToStage(user, s, applicantName, note), 'Candidature envoyée.', () => setNotes((prev) => ({ ...prev, [s.id]: '' })))}
                >
                  Candidater
                </button>
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
