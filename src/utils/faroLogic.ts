import type { RegionKey, StateRecord, SyntheticPublicRecord } from '../data/faroData';

export interface DuplicateCandidate {
  record: SyntheticPublicRecord;
  score: number;
  reasons: string[];
  level: 'Alta' | 'Media' | 'Baja';
}

export interface ChecklistDraftInput {
  aliasTitle: string;
  state: string;
  municipality: string;
  approximateDate: string;
  documentsReady: string[];
  notes: string;
}

export interface SavedChecklistDraft extends ChecklistDraftInput {
  id: string;
  folio: string;
  createdAt: string;
}

export interface ChecklistValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  privacyWarnings: string[];
}

export function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\bma\.(?=\s|$)/g, 'maria')
    .replace(/\bma(?=\s+[a-z])/g, 'maria')
    .replace(/\bj\.(?=\s|$)/g, 'jose')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

export function stringSimilarity(a: string, b: string): number {
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const maxLen = Math.max(na.length, nb.length);
  const dist = levenshteinDistance(na, nb);
  return Math.max(0, 1 - dist / maxLen);
}

export function tokenOverlapSimilarity(a: string, b: string): number {
  const ta = new Set(normalizeText(a).split(' ').filter((t) => t.length > 1));
  const tb = new Set(normalizeText(b).split(' ').filter((t) => t.length > 1));
  if (ta.size === 0 || tb.size === 0) return 0;
  let shared = 0;
  for (const token of ta) {
    if (tb.has(token)) {
      shared += 1;
    } else {
      for (const other of tb) {
        if (Math.abs(token.length - other.length) <= 1 && stringSimilarity(token, other) >= 0.8) {
          shared += 0.85;
          break;
        }
      }
    }
  }
  return Math.min(1, shared / Math.max(ta.size, tb.size));
}

function dayDiff(dateA: string, dateB: string): number | null {
  if (!dateA || !dateB) return null;
  const ta = Date.parse(dateA);
  const tb = Date.parse(dateB);
  if (Number.isNaN(ta) || Number.isNaN(tb)) return null;
  return Math.abs(Math.round((ta - tb) / 86_400_000));
}

export function calculateDuplicateSimilarity(
  query: { fullName: string; state?: string; reportDate?: string },
  candidate: SyntheticPublicRecord
): DuplicateCandidate {
  const reasons: string[] = [];
  const normQuery = normalizeText(query.fullName);
  const normCand = normalizeText(candidate.fullName);

  const editSim = stringSimilarity(normQuery, normCand);
  const tokenSim = tokenOverlapSimilarity(normQuery, normCand);
  const nameSim = Math.max(editSim, tokenSim * 0.96);

  let score = nameSim * 72;

  if (normQuery && normQuery === normCand) {
    reasons.push('Coincidencia nominal normalizada (sin acentos ni abreviaturas)');
  } else if (nameSim >= 0.72) {
    reasons.push('Similitud ortográfica alta en nombre completo');
  } else if (nameSim >= 0.45) {
    reasons.push('Coincidencia parcial en apellidos o nombre');
  }

  if (query.state && query.state !== 'Todas') {
    if (normalizeText(query.state) === normalizeText(candidate.state)) {
      score += 15;
      reasons.push(`Misma entidad (${candidate.state})`);
    }
  }

  if (query.reportDate) {
    const diff = dayDiff(query.reportDate, candidate.reportDate);
    if (diff !== null) {
      if (diff <= 3) {
        score += 13;
        reasons.push(`Fechas cercanas (${diff} día${diff === 1 ? '' : 's'} de diferencia)`);
      } else if (diff <= 14) {
        score += 7;
        reasons.push(`Ventana temporal próxima (${diff} días)`);
      }
    }
  }

  const finalScore = Math.min(99, Math.round(score));
  const level: DuplicateCandidate['level'] =
    finalScore >= 70 ? 'Alta' : finalScore >= 42 ? 'Media' : 'Baja';

  return {
    record: candidate,
    score: finalScore,
    reasons: reasons.length > 0 ? reasons : ['Sin coincidencias relevantes'],
    level,
  };
}

export function findPotentialDuplicates(
  query: { fullName: string; state?: string; reportDate?: string },
  records: SyntheticPublicRecord[],
  minScore = 25
): DuplicateCandidate[] {
  if (!query.fullName.trim()) return [];
  return records
    .map((record) => calculateDuplicateSimilarity(query, record))
    .filter((item) => item.score >= minScore)
    .sort((a, b) => b.score - a.score);
}

export function detectSensitiveDataWarnings(text: string): string[] {
  const warnings: string[] = [];
  if (!text.trim()) return warnings;

  // Detects decimal GPS coordinates (e.g., 25.6866, -100.3161)
  if (/[-+]?\d{1,2}\.\d{3,}\s*[,;\s]\s*[-+]?\d{2,3}\.\d{3,}/.test(text)) {
    warnings.push(
      'Se detectó un patrón similar a coordenadas GPS. No guarde ubicaciones sensibles ni posibles hallazgos en este borrador.'
    );
  }
  // Detects 10-digit Mexican phone numbers
  if (/\b(?:\+?52[\s-]?)?(?:\d[\s-]?){10}\b/.test(text)) {
    warnings.push(
      'Se detectó un posible número telefónico. Evite incluir teléfonos personales de informantes o testigos.'
    );
  }
  // Detects email addresses
  if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text)) {
    warnings.push(
      'Se detectó un correo electrónico. Mantenga identidades de contacto únicamente en canales oficiales protegidos.'
    );
  }
  return warnings;
}

export function validateChecklistInput(input: ChecklistDraftInput): ChecklistValidationResult {
  const errors: Record<string, string> = {};

  if (!input.aliasTitle.trim() || input.aliasTitle.trim().length < 3) {
    errors.aliasTitle = 'Escribe una referencia breve (mínimo 3 caracteres) para identificar este borrador local.';
  }
  if (!input.state.trim()) {
    errors.state = 'Selecciona una entidad federativa.';
  }
  if (!input.municipality.trim()) {
    errors.municipality = 'Indica el municipio o alcaldía correspondiente.';
  }
  if (!input.approximateDate.trim()) {
    errors.approximateDate = 'Selecciona una fecha aproximada de referencia.';
  }

  const combinedText = `${input.aliasTitle} ${input.notes}`;
  const privacyWarnings = detectSensitiveDataWarnings(combinedText);

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    privacyWarnings,
  };
}

export function computeAggregateSummary(states: StateRecord[], region: RegionKey) {
  const filtered = region === 'Todas' ? states : states.filter((s) => s.region === region);
  const count = filtered.length;
  const averageIndex =
    count > 0 ? Math.round(filtered.reduce((acc, s) => acc + s.referenceIndex, 0) / count) : 0;
  const pilotCount = filtered.filter((s) => s.pilotStatus === 'Piloto inicial').length;
  const expansionCount = filtered.filter((s) => s.pilotStatus === 'Expansión prevista').length;
  const highest = [...filtered].sort((a, b) => b.referenceIndex - a.referenceIndex).slice(0, 3);

  return {
    filtered,
    count,
    averageIndex,
    pilotCount,
    expansionCount,
    highest,
  };
}

export function createLocalFolio(stateCode: string): string {
  const cleanCode = (stateCode || 'MX').slice(0, 2).toUpperCase();
  const stamp = Date.now().toString(36).slice(-4).toUpperCase();
  const rand = Math.floor(100 + Math.random() * 900);
  return `BORR-${cleanCode}-${stamp}-${rand}`;
}
