import React, { useState } from 'react';
import { MAX_IMPORT_ROWS, parseMemberList, type ImportedMemberRow } from '../../utils/memberImport';

const EMPTY: ImportedMemberRow = { fullName: '', phone: '', email: '', discipline: '' };
const COLUMNS: Array<[keyof ImportedMemberRow, string]> = [
  ['fullName', 'Nom complet'],
  ['phone', 'Téléphone'],
  ['email', 'Email'],
  ['discipline', 'Discipline'],
];
const FIELD = 'min-h-[38px] w-full rounded-lg border border-slate-200 bg-white px-2 text-sm dark:border-slate-700 dark:bg-slate-900';

export function BulkMemberImport({
  disciplines,
  onImport,
}: {
  disciplines: string[];
  onImport: (rows: ImportedMemberRow[]) => void;
}) {
  const [rows, setRows] = useState<ImportedMemberRow[]>([{ ...EMPTY }]);
  const valid = rows.filter((r) => r.fullName.trim().length >= 2);

  const update = (i: number, key: keyof ImportedMemberRow, value: string) =>
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, [key]: value } : r)));

  const readFile = async (file?: File) => {
    if (!file || file.size > 1_000_000) return;
    const parsed = parseMemberList(await file.text());
    if (parsed.length) setRows(parsed);
  };

  return (
    <details className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
      <summary className="cursor-pointer text-sm font-semibold">Ajouter une liste d’adhérents</summary>
      <div className="mt-3 space-y-3">
        <p className="text-xs text-slate-500">
          Fichier TXT ou CSV (nom ; téléphone ; email ; discipline), {MAX_IMPORT_ROWS} lignes maximum. Les adhérents
          ajoutés par le club sont validés automatiquement.
        </p>
        <input
          type="file"
          accept=".txt,.csv,text/plain,text/csv"
          aria-label="Choisir un fichier d’adhérents"
          onChange={(e) => {
            void readFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <datalist id="bulk-disciplines">
          {disciplines.map((d) => (
            <option key={d} value={d} />
          ))}
        </datalist>
        <div className="max-h-80 overflow-auto">
          <table className="w-full min-w-[560px]">
            <thead>
              <tr>
                {COLUMNS.map(([key, label]) => (
                  <th key={key} className="p-1 text-left text-xs">{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  {COLUMNS.map(([key, label]) => (
                    <td key={key} className="p-1">
                      <input
                        className={FIELD}
                        aria-label={`${label}, ligne ${i + 1}`}
                        list={key === 'discipline' ? 'bulk-disciplines' : undefined}
                        value={row[key]}
                        onChange={(e) => update(i, key, e.target.value)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex gap-2">
          <button type="button" className="rounded-lg border px-3 py-2 text-sm" onClick={() => setRows((p) => [...p, { ...EMPTY }])}>
            + Ligne
          </button>
          <button
            type="button"
            disabled={!valid.length}
            className="rounded-lg bg-petrol-800 px-4 py-2 text-sm text-white disabled:opacity-40"
            onClick={() => {
              onImport(valid);
              setRows([{ ...EMPTY }]);
            }}
          >
            Ajouter {valid.length} adhérent(s)
          </button>
        </div>
      </div>
    </details>
  );
}
