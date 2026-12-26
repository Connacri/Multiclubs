export interface ImportedMemberRow {
  fullName: string;
  phone: string;
  email: string;
  discipline: string;
}

const HEADER = /^(nom|name|full ?name|nom complet|prenom|prénom)$/i;
export const MAX_IMPORT_ROWS = 500;

function splitLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else quoted = !quoted;
    } else if (ch === sep && !quoted) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/** Colonnes : nom ; téléphone ; email ; discipline (séparateur ; , ou tabulation). */
export function parseMemberList(text: string): ImportedMemberRow[] {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const sep = lines[0].includes('\t') ? '\t' : lines[0].includes(';') ? ';' : ',';
  const rows = lines.map((l) => splitLine(l, sep));
  if (HEADER.test(rows[0][0] || '')) rows.shift();
  return rows
    .map(([fullName = '', phone = '', email = '', discipline = '']) => ({
      fullName: fullName.slice(0, 120),
      phone,
      email: email.toLowerCase(),
      discipline,
    }))
    .filter((r) => r.fullName.length >= 2)
    .slice(0, MAX_IMPORT_ROWS);
}

const phoneKey = (v?: string) => (v || '').replace(/\D/g, '');
const textKey = (v?: string) => (v || '').trim().toLowerCase();

/** Doublon : même couple (email, nom) ou même couple (nom, téléphone) — un parent peut partager son email ou numéro. */
export function dedupeImport(
  rows: ImportedMemberRow[],
  existing: ReadonlyArray<{ fullName: string; phone?: string; email?: string }>
): ImportedMemberRow[] {
  const seen = new Set<string>();
  const keys = (r: { fullName: string; phone?: string; email?: string }) => [
    ...(r.email ? [`e:${textKey(r.email)}|${textKey(r.fullName)}`] : []),
    `n:${textKey(r.fullName)}|${phoneKey(r.phone)}`,
  ];
  existing.forEach((m) => keys(m).forEach((k) => seen.add(k)));
  return rows.filter((r) => {
    const k = keys(r);
    if (k.some((x) => seen.has(x))) return false;
    k.forEach((x) => seen.add(x));
    return true;
  });
}
