import { normalizeText, stringSimilarity, tokenOverlapSimilarity } from './faroLogic';

export type DatePrecision = 'exacta' | 'aproximada' | 'sin_fecha';
export type PersonRecordStatus = 'en_revision' | 'validado' | 'archivado';
export type ReviewDecision = 'pendiente' | 'confirmado_duplicado' | 'descartado';

export interface IdentityRecord {
  id: string;
  rawName: string;
  normalizedName: string;
  nameTokens: string[];
  rawDateInput: string;
  eventDate: string; // YYYY-MM-DD or ''
  datePrecision: DatePrecision;
  state: string;
  municipality: string;
  normalizedLocation: string;
  sourceRef: string;
  status: PersonRecordStatus;
}

export interface DuplicatePairProposal {
  key: string;
  recordAId: string;
  recordBId: string;
  recordAName: string;
  recordBName: string;
  similarityScore: number;
  matchReasons: string[];
}

export function normalizeDateInput(raw: string): {
  eventDate: string;
  datePrecision: DatePrecision;
} {
  const clean = raw.trim();
  if (!clean) return { eventDate: '', datePrecision: 'sin_fecha' };

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return { eventDate: clean, datePrecision: 'exacta' };
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = clean.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, '0');
    const month = dmy[2].padStart(2, '0');
    const year = dmy[3];
    if (Number(month) >= 1 && Number(month) <= 12 && Number(day) >= 1 && Number(day) <= 31) {
      return { eventDate: `${year}-${month}-${day}`, datePrecision: 'exacta' };
    }
  }

  // Natural Spanish date: 14 de marzo de 2025
  const months: Record<string, string> = {
    enero: '01',
    febrero: '02',
    marzo: '03',
    abril: '04',
    mayo: '05',
    junio: '06',
    julio: '07',
    agosto: '08',
    septiembre: '09',
    setiembre: '09',
    octubre: '10',
    noviembre: '11',
    diciembre: '12',
  };
  const nat = normalizeText(clean).match(/^(\d{1,2})\s+de\s+([a-z]+)\s+de\s+(20\d{2})$/);
  if (nat && months[nat[2]]) {
    const day = nat[1].padStart(2, '0');
    return { eventDate: `${nat[3]}-${months[nat[2]]}-${day}`, datePrecision: 'exacta' };
  }

  // Year only -> approximate mid-year
  const yr = clean.match(/\b(19\d{2}|20\d{2})\b/);
  if (yr) {
    return { eventDate: `${yr[1]}-01-01`, datePrecision: 'aproximada' };
  }

  return { eventDate: '', datePrecision: 'sin_fecha' };
}

export function normalizeLocation(municipality: string, state: string): string {
  return `${normalizeText(municipality)}, ${normalizeText(state)}`.replace(/^,\s*|\s*,\s*$/g, '');
}

export function buildNormalizedPerson(input: {
  id: string;
  rawName: string;
  rawDateInput: string;
  state: string;
  municipality: string;
  sourceRef: string;
  status?: PersonRecordStatus;
}): IdentityRecord {
  const normalizedName = normalizeText(input.rawName).slice(0, 120);
  const nameTokens = normalizedName
    .split(' ')
    .filter((t) => t.length >= 2)
    .slice(0, 8);
  const { eventDate, datePrecision } = normalizeDateInput(input.rawDateInput);
  const normalizedLocation = normalizeLocation(input.municipality, input.state).slice(0, 120);

  return {
    id: input.id,
    rawName: input.rawName.trim().slice(0, 120),
    normalizedName,
    nameTokens: nameTokens.length > 0 ? nameTokens : ['sin'],
    rawDateInput: input.rawDateInput.trim().slice(0, 40),
    eventDate,
    datePrecision,
    state: input.state.trim().slice(0, 40),
    municipality: input.municipality.trim().slice(0, 80),
    normalizedLocation,
    sourceRef: input.sourceRef.trim().slice(0, 80),
    status: input.status ?? 'en_revision',
  };
}

function dateDiffDays(a: string, b: string): number | null {
  if (!a || !b) return null;
  const ta = Date.parse(a);
  const tb = Date.parse(b);
  if (Number.isNaN(ta) || Number.isNaN(tb)) return null;
  return Math.abs(Math.round((ta - tb) / 86_400_000));
}

export function detectDuplicatePairs(
  records: IdentityRecord[],
  minScore = 52
): DuplicatePairProposal[] {
  const proposals: DuplicatePairProposal[] = [];

  for (let i = 0; i < records.length; i++) {
    for (let j = i + 1; j < records.length; j++) {
      const a = records[i];
      const b = records[j];
      const reasons: string[] = [];

      const editSim = stringSimilarity(a.normalizedName, b.normalizedName);
      const tokenSim = tokenOverlapSimilarity(a.normalizedName, b.normalizedName);
      const nameSim = Math.max(editSim, tokenSim * 0.96);

      let score = nameSim * 70;
      if (a.normalizedName === b.normalizedName) {
        reasons.push('Nombre idéntico tras normalización');
      } else if (nameSim >= 0.72) {
        reasons.push('Similitud ortográfica alta en nombre');
      } else if (nameSim >= 0.5) {
        reasons.push('Coincidencia parcial de nombres o apellidos');
      }

      if (normalizeText(a.state) === normalizeText(b.state)) {
        score += 12;
        reasons.push(`Misma entidad (${a.state})`);
        if (normalizeText(a.municipality) === normalizeText(b.municipality)) {
          score += 6;
          reasons.push(`Mismo municipio (${a.municipality})`);
        }
      }

      const diff = dateDiffDays(a.eventDate, b.eventDate);
      if (diff !== null) {
        if (diff <= 3) {
          score += 12;
          reasons.push(`Fechas muy próximas (${diff} día${diff === 1 ? '' : 's'})`);
        } else if (diff <= 14) {
          score += 6;
          reasons.push(`Ventana temporal cercana (${diff} días)`);
        }
      }

      const finalScore = Math.min(99, Math.round(score));
      if (finalScore >= minScore) {
        const sortedIds = [a.id, b.id].sort();
        proposals.push({
          key: `${sortedIds[0]}__${sortedIds[1]}`,
          recordAId: a.id,
          recordBId: b.id,
          recordAName: a.rawName,
          recordBName: b.rawName,
          similarityScore: finalScore,
          matchReasons: reasons.slice(0, 6),
        });
      }
    }
  }

  return proposals.sort((x, y) => y.similarityScore - x.similarityScore);
}

export function createProtectedRefCode(stateCode: string): string {
  const cleanCode = (stateCode || 'MX').slice(0, 2).toUpperCase();
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  const rand = Math.floor(100 + Math.random() * 900);
  return `RESG-${cleanCode}-${stamp}-${rand}`;
}

export const NEXTJS_POSTGIS_SQL_REFERENCE = `-- Esquema de referencia PostgreSQL / PostGIS para futura migración Next.js (FARO-IDENTIDAD)
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE faro_normalized_persons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id TEXT NOT NULL,
  raw_name VARCHAR(120) NOT NULL,
  normalized_name VARCHAR(120) NOT NULL,
  name_tokens TEXT[] NOT NULL,
  event_date DATE NULL,
  date_precision VARCHAR(16) NOT NULL CHECK (date_precision IN ('exacta','aproximada','sin_fecha')),
  state VARCHAR(40) NOT NULL,
  municipality VARCHAR(80) NOT NULL,
  normalized_location VARCHAR(120) NOT NULL,
  source_ref VARCHAR(80) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'en_revision'
    CHECK (status IN ('en_revision','validado','archivado')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_faro_persons_trgm ON faro_normalized_persons USING GIN (normalized_name gin_trgm_ops);
CREATE INDEX idx_faro_persons_loc ON faro_normalized_persons (state, municipality);

CREATE TABLE faro_duplicate_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  record_a_id UUID NOT NULL REFERENCES faro_normalized_persons(id),
  record_b_id UUID NOT NULL REFERENCES faro_normalized_persons(id),
  similarity_score NUMERIC(5,2) NOT NULL CHECK (similarity_score BETWEEN 0 AND 100),
  match_reasons TEXT[] NOT NULL,
  decision VARCHAR(24) NOT NULL DEFAULT 'pendiente'
    CHECK (decision IN ('pendiente','confirmado_duplicado','descartado')),
  reviewer_note VARCHAR(500) NOT NULL DEFAULT '',
  reviewed_by TEXT NULL,
  reviewed_at TIMESTAMPTZ NULL,
  CHECK (record_a_id <> record_b_id)
);

-- Espacio privado separado: nunca expuesto en vistas públicas
CREATE TABLE faro_protected_intake (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code VARCHAR(32) UNIQUE NOT NULL,
  state VARCHAR(40) NOT NULL,
  municipality VARCHAR(80) NOT NULL,
  source_type VARCHAR(32) NOT NULL,
  summary VARCHAR(600) NOT NULL,
  verification_status VARCHAR(32) NOT NULL DEFAULT 'pendiente_canalizacion',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);`;
