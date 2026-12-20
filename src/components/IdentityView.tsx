import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Database,
  Download,
  FileCheck2,
  Lock,
  LogOut,
  Shield,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { MEXICO_STATES } from '../data/faroData';
import { useFirebaseAuth } from '../context/FirebaseProvider';
import {
  createDuplicateReview,
  createNormalizedPerson,
  createProtectedTip,
  fetchDuplicateReviews,
  fetchNormalizedPersons,
  fetchProtectedTips,
  markProtectedTipChanneled,
  removeDuplicateReview,
  removeNormalizedPerson,
  removeProtectedTip,
  resolveDuplicateReview,
  updateNormalizedPersonStatus,
  type CloudDuplicateReview,
  type CloudNormalizedPerson,
  type CloudPersonStatus,
  type CloudProtectedTip,
  type CloudReviewDecision,
  type CloudTipSourceType,
} from '../lib/faroRepository';
import { detectSensitiveDataWarnings } from '../utils/faroLogic';
import {
  buildNormalizedPerson,
  createProtectedRefCode,
  detectDuplicatePairs,
  NEXTJS_POSTGIS_SQL_REFERENCE,
  normalizeDateInput,
  normalizeLocation,
  type DuplicatePairProposal,
  type IdentityRecord,
} from '../utils/identityLogic';
import { normalizeText } from '../utils/faroLogic';
import type { ViewId } from './TopNav';

export type IdentityTab = 'records' | 'reviews' | 'confidential' | 'schema';

interface IdentityViewProps {
  onNavigate: (view: ViewId) => void;
}

interface LocalReviewRecord {
  id: string;
  recordAId: string;
  recordBId: string;
  recordAName: string;
  recordBName: string;
  similarityScore: number;
  matchReasons: string[];
  decision: CloudReviewDecision;
  reviewerNote: string;
  createdAtLabel: string;
}

interface LocalProtectedTipRecord {
  id: string;
  referenceCode: string;
  state: string;
  municipality: string;
  sourceType: CloudTipSourceType;
  summary: string;
  verificationStatus: 'pendiente_canalizacion' | 'canalizado_oficial';
  createdAtLabel: string;
}

const LOCAL_PERSONS_KEY = 'sosmx_identidad_persons_v1';
const LOCAL_REVIEWS_KEY = 'sosmx_identidad_reviews_v1';
const LOCAL_TIPS_KEY = 'sosmx_identidad_tips_v1';

const SOURCE_TYPE_LABELS: Record<CloudTipSourceType, string> = {
  referencia_documental: 'Referencia documental',
  nota_publica: 'Nota o publicación pública',
  testimonio_para_canalizar: 'Testimonio para canalizar a autoridad',
};

const PRECISION_LABELS = {
  exacta: 'Exacta',
  aproximada: 'Aproximada',
  sin_fecha: 'Sin fecha',
} as const;

const STATUS_LABELS: Record<CloudPersonStatus, string> = {
  en_revision: 'En revisión',
  validado: 'Validado',
  archivado: 'Archivado',
};

const DECISION_LABELS: Record<CloudReviewDecision, string> = {
  pendiente: 'Pendiente de revisión',
  confirmado_duplicado: 'Duplicado confirmado',
  descartado: 'Descartado (distintos)',
};

const FIRESTORE_COLLECTIONS = [
  {
    path: '/users/{userId}',
    entity: 'UserProfile',
    access: 'Solo propietario verificado',
    purpose: 'Perfil básico del espacio privado.',
  },
  {
    path: '/users/{userId}/checklistDrafts/{draftId}',
    entity: 'ChecklistDraft',
    access: 'Solo propietario (archivo inmutable)',
    purpose: 'Borradores de carpetas documentales para familias.',
  },
  {
    path: '/users/{userId}/documentAnalyses/{analysisId}',
    entity: 'DocumentAnalysisRecord',
    access: 'Solo propietario (inmutable tras crear)',
    purpose: 'Resúmenes estructurados guardados desde FARO-IA.',
  },
  {
    path: '/users/{userId}/normalizedPersons/{personId}',
    entity: 'NormalizedPerson',
    access: 'Solo propietario (archivo bloquea edición)',
    purpose: 'Nombres, fechas y ubicaciones generales normalizadas.',
  },
  {
    path: '/users/{userId}/duplicateReviews/{reviewId}',
    entity: 'DuplicateReview',
    access: 'Solo propietario (decisión única final)',
    purpose: 'Cola de cotejo humano para posibles pares duplicados.',
  },
  {
    path: '/users/{userId}/protectedTips/{tipId}',
    entity: 'ProtectedTip',
    access: 'Estrictamente privado (nunca público)',
    purpose: 'Notas confidenciales previas a canalización 089 / CNB.',
  },
];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed as T;
  } catch {
    return fallback;
  }
}

function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota issues
  }
}

function pairKey(a: string, b: string): string {
  return [a, b].sort().join('__');
}

export function IdentityView({ onNavigate }: IdentityViewProps) {
  const { user, authReady, authBusy, authError, signInWithGoogle, signOutUser } =
    useFirebaseAuth();
  const isCloudMode = Boolean(user && user.emailVerified);

  const [tab, setTab] = useState<IdentityTab>('records');
  const [personSearch, setPersonSearch] = useState('');
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [loadingCloud, setLoadingCloud] = useState(false);

  // Local state (zero-credit offline mode)
  const [localPersons, setLocalPersons] = useState<IdentityRecord[]>([]);
  const [localReviews, setLocalReviews] = useState<LocalReviewRecord[]>([]);
  const [localTips, setLocalTips] = useState<LocalProtectedTipRecord[]>([]);

  // Cloud state (Firebase Firestore owner-only)
  const [cloudPersons, setCloudPersons] = useState<CloudNormalizedPerson[]>([]);
  const [cloudReviews, setCloudReviews] = useState<CloudDuplicateReview[]>([]);
  const [cloudTips, setCloudTips] = useState<CloudProtectedTip[]>([]);

  // Form: NormalizedPerson
  const [rawName, setRawName] = useState('');
  const [rawDateInput, setRawDateInput] = useState('');
  const [personState, setPersonState] = useState('Nuevo León');
  const [personMunicipality, setPersonMunicipality] = useState('');
  const [sourceRef, setSourceRef] = useState('');
  const [personError, setPersonError] = useState<string | null>(null);
  const [personFeedback, setPersonFeedback] = useState<string | null>(null);
  const [savingPerson, setSavingPerson] = useState(false);

  // Reviews notes per pair/review id
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [reviewFeedback, setReviewFeedback] = useState<string | null>(null);

  // Form: ProtectedTip (private intake only)
  const [tipState, setTipState] = useState('Nuevo León');
  const [tipMunicipality, setTipMunicipality] = useState('');
  const [tipSourceType, setTipSourceType] =
    useState<CloudTipSourceType>('referencia_documental');
  const [tipSummary, setTipSummary] = useState('');
  const [tipError, setTipError] = useState<string | null>(null);
  const [tipFeedback, setTipFeedback] = useState<string | null>(null);
  const [savingTip, setSavingTip] = useState(false);

  // SQL Copy state
  const [sqlCopied, setSqlCopied] = useState(false);

  useEffect(() => {
    const storedPersons = loadJson<IdentityRecord[] | null>(LOCAL_PERSONS_KEY, null);
    if (storedPersons && Array.isArray(storedPersons)) {
      setLocalPersons(storedPersons);
    } else {
      setLocalPersons([]);
      saveJson(LOCAL_PERSONS_KEY, []);
    }
    setLocalReviews(loadJson<LocalReviewRecord[]>(LOCAL_REVIEWS_KEY, []));
    setLocalTips(loadJson<LocalProtectedTipRecord[]>(LOCAL_TIPS_KEY, []));
  }, []);

  const refreshCloudData = useCallback(async () => {
    if (!authReady || !user || !user.emailVerified) {
      setCloudPersons([]);
      setCloudReviews([]);
      setCloudTips([]);
      return;
    }
    setLoadingCloud(true);
    setCloudError(null);
    try {
      const [persons, reviews, tips] = await Promise.all([
        fetchNormalizedPersons(user.uid),
        fetchDuplicateReviews(user.uid),
        fetchProtectedTips(user.uid),
      ]);
      setCloudPersons(persons);
      setCloudReviews(reviews);
      setCloudTips(tips);
    } catch {
      setCloudError(
        'No se pudieron cargar tus registros en Firebase. Puedes seguir trabajando en modo local.'
      );
    } finally {
      setLoadingCloud(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void refreshCloudData();
  }, [refreshCloudData]);

  // Unified views of active datasets
  const activePersons: IdentityRecord[] = useMemo(() => {
    if (!isCloudMode) return localPersons;
    return cloudPersons.map((p) => ({
      id: p.id,
      rawName: p.rawName,
      normalizedName: p.normalizedName,
      nameTokens: p.nameTokens,
      rawDateInput: p.rawDateInput,
      eventDate: p.eventDate,
      datePrecision: p.datePrecision,
      state: p.state,
      municipality: p.municipality,
      normalizedLocation: p.normalizedLocation,
      sourceRef: p.sourceRef,
      status: p.status,
    }));
  }, [isCloudMode, localPersons, cloudPersons]);

  const activeReviews = isCloudMode ? cloudReviews : localReviews;
  const activeTips = isCloudMode ? cloudTips : localTips;

  const candidatePairs = useMemo(
    () => detectDuplicatePairs(activePersons, 52),
    [activePersons]
  );

  const reviewByPairKey = useMemo(() => {
    const map = new Map<string, CloudDuplicateReview | LocalReviewRecord>();
    for (const r of activeReviews) {
      map.set(pairKey(r.recordAId, r.recordBId), r);
    }
    return map;
  }, [activeReviews]);

  const filteredPersons = useMemo(() => {
    const term = normalizeText(personSearch);
    if (!term) return activePersons;
    return activePersons.filter((person) =>
      normalizeText([
        person.rawName,
        person.normalizedName,
        person.state,
        person.municipality,
        person.sourceRef,
        person.eventDate,
      ].join(' ')).includes(term)
    );
  }, [activePersons, personSearch]);

  const exportPersonsCsv = () => {
    const headers = ['Nombre de referencia', 'Fecha', 'Entidad', 'Municipio', 'Referencia', 'Estado'];
    const rows = filteredPersons.map((p) => [
      p.rawName, p.rawDateInput, p.state, p.municipality, p.sourceRef, STATUS_LABELS[p.status],
    ]);
    const csv = [headers, ...rows].map((row) =>
      row.map((value) => '"' + String(value ?? '').replace(/"/g, '""') + '"').join(',')
    ).join('\\r\\n');
    const blob = new Blob(['\\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'SOSmx-registros-de-mi-espacio.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const pendingReviewsCount = activeReviews.filter((r) => r.decision === 'pendiente').length;
  const unqueuedCandidatesCount = candidatePairs.filter(
    (p) => !reviewByPairKey.has(p.key)
  ).length;

  // Live normalization preview for the Add Person form
  const previewName = normalizeText(rawName);
  const previewDate = normalizeDateInput(rawDateInput);
  const previewLocation = normalizeLocation(personMunicipality, personState);
  const personSensitiveWarnings = detectSensitiveDataWarnings(
    `${rawName} ${personMunicipality} ${sourceRef}`
  );

  // Live sensitive warnings for confidential intake form
  const tipSensitiveWarnings = detectSensitiveDataWarnings(
    `${tipMunicipality} ${tipSummary}`
  );
  const tipHasGpsCoords = /[-+]?\d{1,2}\.\d{3,}\s*[,;\s]\s*[-+]?\d{2,3}\.\d{3,}/.test(
    `${tipMunicipality} ${tipSummary}`
  );

  const handleAddPerson = async (e: React.FormEvent) => {
    e.preventDefault();
    setPersonError(null);
    setPersonFeedback(null);
    setCloudError(null);

    if (rawName.trim().length < 2) {
      setPersonError('Ingresa un nombre con al menos 2 caracteres.');
      return;
    }
    if (personMunicipality.trim().length < 2) {
      setPersonError('Indica el municipio o alcaldía correspondiente.');
      return;
    }
    if (sourceRef.trim().length < 2) {
      setPersonError('Agrega una referencia de fuente (ej. RNPDNO-NL-01 o boletín).');
      return;
    }

    const normalized = buildNormalizedPerson({
      id: `loc_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
      rawName,
      rawDateInput,
      state: personState,
      municipality: personMunicipality,
      sourceRef,
      status: 'en_revision',
    });

    if (isCloudMode && user) {
      setSavingPerson(true);
      try {
        await createNormalizedPerson(user.uid, {
          rawName: normalized.rawName,
          normalizedName: normalized.normalizedName,
          nameTokens: normalized.nameTokens,
          rawDateInput: normalized.rawDateInput,
          eventDate: normalized.eventDate,
          datePrecision: normalized.datePrecision,
          state: normalized.state,
          municipality: normalized.municipality,
          normalizedLocation: normalized.normalizedLocation,
          sourceRef: normalized.sourceRef,
        });
        await refreshCloudData();
        setPersonFeedback(
          `Registro normalizado guardado en Firebase (${normalized.normalizedName}).`
        );
        setRawName('');
        setRawDateInput('');
        setPersonMunicipality('');
        setSourceRef('');
      } catch {
        setCloudError('No se pudo guardar el registro en Firebase. Intenta de nuevo.');
      } finally {
        setSavingPerson(false);
      }
      return;
    }

    const next = [normalized, ...localPersons];
    setLocalPersons(next);
    saveJson(LOCAL_PERSONS_KEY, next);
    setPersonFeedback(
      `Registro normalizado guardado localmente (${normalized.normalizedName}).`
    );
    setRawName('');
    setRawDateInput('');
    setPersonMunicipality('');
    setSourceRef('');
  };

  const handlePersonStatusChange = async (
    personId: string,
    nextStatus: CloudPersonStatus
  ) => {
    setCloudError(null);
    if (isCloudMode && user) {
      try {
        await updateNormalizedPersonStatus(user.uid, personId, nextStatus);
        setCloudPersons((prev) =>
          prev.map((p) => (p.id === personId ? { ...p, status: nextStatus } : p))
        );
      } catch {
        setCloudError('No fue posible actualizar el estado del registro.');
      }
      return;
    }

    const next = localPersons.map((p) =>
      p.id === personId ? { ...p, status: nextStatus } : p
    );
    setLocalPersons(next);
    saveJson(LOCAL_PERSONS_KEY, next);
  };

  const handleDeletePerson = async (personId: string) => {
    setCloudError(null);
    if (isCloudMode && user) {
      try {
        await removeNormalizedPerson(user.uid, personId);
        setCloudPersons((prev) => prev.filter((p) => p.id !== personId));
      } catch {
        setCloudError('No fue posible eliminar el registro.');
      }
      return;
    }

    const next = localPersons.filter((p) => p.id !== personId);
    setLocalPersons(next);
    saveJson(LOCAL_PERSONS_KEY, next);
  };

  const handleSeedDemoIntoCloud = async () => {
    if (!isCloudMode || !user) return;
    setSavingPerson(true);
    setCloudError(null);
    try {
      for (const seed of DEMO_SEED_PERSONS.slice(0, 2)) {
        await createNormalizedPerson(user.uid, {
          rawName: seed.rawName,
          normalizedName: seed.normalizedName,
          nameTokens: seed.nameTokens,
          rawDateInput: seed.rawDateInput,
          eventDate: seed.eventDate,
          datePrecision: seed.datePrecision,
          state: seed.state,
          municipality: seed.municipality,
          normalizedLocation: seed.normalizedLocation,
          sourceRef: seed.sourceRef,
        });
      }
      await refreshCloudData();
      setPersonFeedback('Se cargaron 2 registros sintéticos de ejemplo para probar el cotejo humano.');
    } catch {
      setCloudError('No se pudieron cargar los ejemplos en Firebase.');
    } finally {
      setSavingPerson(false);
    }
  };

  const handleQueuePair = async (proposal: DuplicatePairProposal) => {
    setReviewFeedback(null);
    setCloudError(null);

    if (reviewByPairKey.has(proposal.key)) {
      return;
    }

    if (isCloudMode && user) {
      try {
        await createDuplicateReview(user.uid, {
          recordAId: proposal.recordAId,
          recordBId: proposal.recordBId,
          recordAName: proposal.recordAName,
          recordBName: proposal.recordBName,
          similarityScore: proposal.similarityScore,
          matchReasons: proposal.matchReasons,
        });
        await refreshCloudData();
        setReviewFeedback('Par agregado a tu cola de revisión humana en Firebase.');
      } catch {
        setCloudError('No fue posible enviar el par a revisión en Firebase.');
      }
      return;
    }

    const newRev: LocalReviewRecord = {
      id: `lrev_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
      recordAId: proposal.recordAId,
      recordBId: proposal.recordBId,
      recordAName: proposal.recordAName,
      recordBName: proposal.recordBName,
      similarityScore: proposal.similarityScore,
      matchReasons: proposal.matchReasons,
      decision: 'pendiente',
      reviewerNote: '',
      createdAtLabel: new Date().toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
    };
    const next = [newRev, ...localReviews];
    setLocalReviews(next);
    saveJson(LOCAL_REVIEWS_KEY, next);
    setReviewFeedback('Par agregado a la cola de revisión humana local.');
  };

  const handleResolveReview = async (
    reviewId: string,
    decision: 'confirmado_duplicado' | 'descartado'
  ) => {
    const note = (noteDrafts[reviewId] ?? '').trim();
    setReviewFeedback(null);
    setCloudError(null);

    if (isCloudMode && user) {
      try {
        await resolveDuplicateReview(user.uid, reviewId, decision, note);
        setCloudReviews((prev) =>
          prev.map((r) =>
            r.id === reviewId ? { ...r, decision, reviewerNote: note } : r
          )
        );
        setReviewFeedback('Decisión humana registrada y bloqueada para trazabilidad.');
      } catch {
        setCloudError('No fue posible registrar la decisión en Firebase.');
      }
      return;
    }

    const next = localReviews.map((r) =>
      r.id === reviewId ? { ...r, decision, reviewerNote: note } : r
    );
    setLocalReviews(next);
    saveJson(LOCAL_REVIEWS_KEY, next);
    setReviewFeedback('Decisión humana registrada y bloqueada localmente.');
  };

  const handleDeleteReview = async (reviewId: string) => {
    setCloudError(null);
    if (isCloudMode && user) {
      try {
        await removeDuplicateReview(user.uid, reviewId);
        setCloudReviews((prev) => prev.filter((r) => r.id !== reviewId));
      } catch {
        setCloudError('No fue posible eliminar esta revisión.');
      }
      return;
    }
    const next = localReviews.filter((r) => r.id !== reviewId);
    setLocalReviews(next);
    saveJson(LOCAL_REVIEWS_KEY, next);
  };

  const handleSaveTip = async (e: React.FormEvent) => {
    e.preventDefault();
    setTipError(null);
    setTipFeedback(null);
    setCloudError(null);

    if (tipHasGpsCoords) {
      setTipError(
        'Por seguridad, este registro privado no acepta coordenadas GPS. Retira las coordenadas e indica únicamente entidad, municipio y referencia documental.'
      );
      return;
    }
    if (tipMunicipality.trim().length < 2) {
      setTipError('Indica únicamente el municipio o alcaldía general (mínimo 2 caracteres).');
      return;
    }
    if (tipSummary.trim().length < 10) {
      setTipError('Describe la referencia documental en al menos 10 caracteres.');
      return;
    }

    const stObj = MEXICO_STATES.find((s) => s.name === tipState);
    const refCode = createProtectedRefCode(stObj?.code ?? 'MX');

    if (isCloudMode && user) {
      setSavingTip(true);
      try {
        await createProtectedTip(user.uid, {
          referenceCode: refCode,
          state: tipState,
          municipality: tipMunicipality,
          sourceType: tipSourceType,
          summary: tipSummary,
        });
        await refreshCloudData();
        setTipFeedback(
          `Nota confidencial guardada solo en tu cuenta privada (${refCode}). Nunca se publica.`
        );
        setTipMunicipality('');
        setTipSummary('');
      } catch {
        setCloudError('No se pudo resguardar la nota confidencial en Firebase.');
      } finally {
        setSavingTip(false);
      }
      return;
    }

    const newTip: LocalProtectedTipRecord = {
      id: `ltip_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
      referenceCode: refCode,
      state: tipState,
      municipality: tipMunicipality.trim(),
      sourceType: tipSourceType,
      summary: tipSummary.trim(),
      verificationStatus: 'pendiente_canalizacion',
      createdAtLabel: new Date().toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
    };
    const next = [newTip, ...localTips];
    setLocalTips(next);
    saveJson(LOCAL_TIPS_KEY, next);
    setTipFeedback(
      `Nota confidencial guardada únicamente en este navegador (${refCode}). Nunca se publica.`
    );
    setTipMunicipality('');
    setTipSummary('');
  };

  const handleMarkTipChanneled = async (tipId: string) => {
    setCloudError(null);
    if (isCloudMode && user) {
      try {
        await markProtectedTipChanneled(user.uid, tipId);
        setCloudTips((prev) =>
          prev.map((t) =>
            t.id === tipId ? { ...t, verificationStatus: 'canalizado_oficial' } : t
          )
        );
      } catch {
        setCloudError('No fue posible marcar la nota como canalizada.');
      }
      return;
    }
    const next = localTips.map((t) =>
      t.id === tipId ? { ...t, verificationStatus: 'canalizado_oficial' as const } : t
    );
    setLocalTips(next);
    saveJson(LOCAL_TIPS_KEY, next);
  };

  const handleDeleteTip = async (tipId: string) => {
    setCloudError(null);
    if (isCloudMode && user) {
      try {
        await removeProtectedTip(user.uid, tipId);
        setCloudTips((prev) => prev.filter((t) => t.id !== tipId));
      } catch {
        setCloudError('No fue posible eliminar la nota confidencial.');
      }
      return;
    }
    const next = localTips.filter((t) => t.id !== tipId);
    setLocalTips(next);
    saveJson(LOCAL_TIPS_KEY, next);
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(NEXTJS_POSTGIS_SQL_REFERENCE);
      setSqlCopied(true);
      window.setTimeout(() => setSqlCopied(false), 2500);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="bg-[#FAF8F4] pb-20">
      {/* Editorial Header */}
      <section className="border-b border-[#DED9CE] bg-white py-8 lg:py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
            <div className="max-w-3xl">
              <p className="text-xs font-medium text-[#5C5A55]">
                FARO-IDENTIDAD · Normalización, cotejo humano y resguardo confidencial
              </p>
              <h1 className="mt-2 font-serif text-3xl font-medium leading-tight tracking-tight text-[#1B1E23] sm:text-4xl">
                Base estructurada para ordenar registros y detectar duplicados
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[#43423E] sm:text-base">
                Estandariza nombres en español, fechas heterogéneas y ubicaciones generales (entidad y municipio) sin créditos de IA. Toda coincidencia pasa siempre por validación humana.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('metodologia')}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 self-start rounded-md border border-[#CFC9BC] bg-[#FAF8F4] px-4 py-2 text-xs font-medium text-[#1B1E23] transition-colors hover:bg-[#EFECE6] cursor-pointer whitespace-nowrap sm:text-sm"
            >
              Ver arquitectura FARO-360
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Calm, explicit ethical boundary banner */}
          <div className="mt-5 flex items-start gap-3 rounded-lg border border-[#D9B6A8] bg-[#F7ECE8]/75 px-4 py-3">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#9A3F20]" />
            <p className="text-xs leading-relaxed text-[#4F2516]">
              <strong className="text-[#7A2F16]">Salvaguarda humanitaria:</strong> este módulo no rastrea rumores para señalar fosas ni publica coordenadas abiertas o anónimas. Los avisos reales deben canalizarse por <strong>911</strong>, <strong>089 (denuncia anónima)</strong>, la <strong>CNB</strong> o fiscalías.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        {/* Optional Cloud Sync Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#DED9CE] bg-white px-5 py-3">
          <div className="flex items-start gap-3">
            <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-[#1B3B5F]" />
            <div>
              <p className="text-sm font-medium text-[#1B1E23]">
                {isCloudMode
                  ? `Respaldo privado en Firebase activo (${user?.displayName || user?.email})`
                  : 'Modo local gratuito sin registro · Sincronización opcional con Google'}
              </p>
              <p className="text-xs text-[#5C5A55]">
                {isCloudMode
                  ? 'Las colecciones normalizedPersons, duplicateReviews y protectedTips son accesibles exclusivamente para tu cuenta verificada.'
                  : 'Todo funciona en tu navegador sin créditos ni servidor. Conecta Google si deseas resguardar tus tablas en Firebase.'}
              </p>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={() => void signOutUser()}
              disabled={authBusy}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#DED9CE] px-3.5 py-1.5 text-xs font-medium text-[#1B1E23] hover:bg-[#EFECE6] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              Cerrar sesión
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={authBusy}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#1B3B5F] px-3.5 py-1.5 text-xs font-medium text-[#1B3B5F] hover:bg-[#EBF0F5] cursor-pointer whitespace-nowrap"
            >
              <Cloud className="h-3.5 w-3.5" />
              Sincronizar con Google
            </button>
          )}
        </div>

        {(authError || cloudError) && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2 rounded-md border border-[#D9B6A8] bg-[#F7ECE8] p-3.5 text-xs text-[#7A2F16]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{authError || cloudError}</span>
          </div>
        )}

        {/* Underline Tabs */}
        <div
          role="tablist"
          aria-label="Secciones de FARO-IDENTIDAD"
          className="mb-8 flex flex-wrap gap-1 border-b border-[#DED9CE]"
        >
          {(
            [
              {
                id: 'records',
                label: `Registros normalizados (${activePersons.length})`,
                icon: FileCheck2,
              },
              {
                id: 'reviews',
                label: `Cola de revisión humana (${pendingReviewsCount + unqueuedCandidatesCount})`,
                icon: UserCheck,
              },
              {
                id: 'confidential',
                label: `Recepción confidencial (${activeTips.length})`,
                icon: Lock,
              },
              {
                id: 'schema',
                label: 'Esquema BD y Next.js',
                icon: Database,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`relative inline-flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-[#1B3B5F]'
                    : 'text-[#5C5A55] hover:text-[#1B1E23]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-[-1px] h-[2px] bg-[#1B3B5F]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: Registros normalizados */}
        {tab === 'records' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="rounded-lg border border-[#DED9CE] bg-white p-6 lg:col-span-5">
              <h2 className="font-serif text-xl font-medium text-[#1B1E23]">
                Agregar y normalizar registro
              </h2>
              <p className="mt-1 text-xs text-[#5C5A55]">
                Acepta acentos, abreviaturas como <span className="font-mono">Ma.</span> o{' '}
                <span className="font-mono">J.</span>, y fechas en varios formatos en español.
              </p>

              <form onSubmit={(e) => void handleAddPerson(e)} noValidate className="mt-5 space-y-4">
                <div>
                  <label htmlFor="id-raw-name" className="block text-sm font-medium text-[#1B1E23]">
                    Nombre de referencia <span className="text-[#9A3F20]">*</span>
                  </label>
                  <input
                    id="id-raw-name"
                    type="text"
                    maxLength={120}
                    value={rawName}
                    onChange={(e) => setRawName(e.target.value)}
                    placeholder="Ej. Ma. Elena Garza Morales"
                    className="mt-1.5 w-full rounded-md border border-[#CFC9BC] px-3.5 py-2.5 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="id-raw-date" className="block text-sm font-medium text-[#1B1E23]">
                      Fecha (texto libre)
                    </label>
                    <input
                      id="id-raw-date"
                      type="text"
                      maxLength={40}
                      value={rawDateInput}
                      onChange={(e) => setRawDateInput(e.target.value)}
                      placeholder="14/03/2025 o 14 de marzo de 2025"
                      className="mt-1.5 w-full rounded-md border border-[#CFC9BC] px-3 py-2.5 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                    />
                  </div>
                  <div>
                    <label htmlFor="id-source-ref" className="block text-sm font-medium text-[#1B1E23]">
                      Referencia documental <span className="text-[#9A3F20]">*</span>
                    </label>
                    <input
                      id="id-source-ref"
                      type="text"
                      maxLength={80}
                      value={sourceRef}
                      onChange={(e) => setSourceRef(e.target.value)}
                      placeholder="Ej. RNPDNO-NL-04"
                      className="mt-1.5 w-full rounded-md border border-[#CFC9BC] px-3 py-2.5 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="id-state" className="block text-sm font-medium text-[#1B1E23]">
                      Entidad federativa
                    </label>
                    <select
                      id="id-state"
                      value={personState}
                      onChange={(e) => setPersonState(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-[#CFC9BC] bg-white px-3 py-2.5 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                    >
                      {MEXICO_STATES.map((st) => (
                        <option key={st.code} value={st.name}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="id-municipality" className="block text-sm font-medium text-[#1B1E23]">
                      Municipio <span className="text-[#9A3F20]">*</span>
                    </label>
                    <input
                      id="id-municipality"
                      type="text"
                      maxLength={80}
                      value={personMunicipality}
                      onChange={(e) => setPersonMunicipality(e.target.value)}
                      placeholder="Ej. Monterrey"
                      className="mt-1.5 w-full rounded-md border border-[#CFC9BC] px-3 py-2.5 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                    />
                  </div>
                </div>

                {/* Live normalization preview */}
                {(rawName.trim() || rawDateInput.trim() || personMunicipality.trim()) && (
                  <div className="rounded-md border border-[#EAE5DC] bg-[#FAF8F4] p-3.5 text-xs">
                    <p className="font-semibold text-[#1B3B5F]">Vista previa normalizada</p>
                    <dl className="mt-2 space-y-1 text-[#43423E]">
                      <div>
                        <dt className="inline text-[#5C5A55]">Nombre: </dt>
                        <dd className="inline font-mono text-[#1B1E23]">{previewName || '—'}</dd>
                      </div>
                      <div>
                        <dt className="inline text-[#5C5A55]">Fecha ISO: </dt>
                        <dd className="inline font-mono tabular-nums text-[#1B1E23]">
                          {previewDate.eventDate || 'sin fecha'} ({PRECISION_LABELS[previewDate.datePrecision]})
                        </dd>
                      </div>
                      <div>
                        <dt className="inline text-[#5C5A55]">Ubicación: </dt>
                        <dd className="inline font-mono text-[#1B1E23]">{previewLocation || '—'}</dd>
                      </div>
                    </dl>
                  </div>
                )}

                {personSensitiveWarnings.length > 0 && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-[#D9B6A8] bg-[#F7ECE8] p-3 text-xs text-[#7A2F16]"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <ul className="space-y-1">
                      {personSensitiveWarnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {personError && (
                  <p role="alert" className="text-xs font-medium text-[#9A3F20]">
                    {personError}
                  </p>
                )}

                {personFeedback && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-md border border-[#B8D0C2] bg-[#EAF1ED] p-3 text-xs text-[#1E3B2B]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2F523E]" />
                    <span>{personFeedback}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingPerson}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#1B3B5F] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#132B47] disabled:opacity-50 cursor-pointer"
                >
                  {savingPerson
                    ? 'Guardando…'
                    : isCloudMode
                    ? 'Normalizar y guardar en Firebase'
                    : 'Normalizar y guardar localmente'}
                </button>
              </form>
            </div>

            <div className="rounded-lg border border-[#DED9CE] bg-white p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE5DC] pb-4">
                <div>
                  <h2 className="font-serif text-xl font-medium text-[#1B1E23]">
                    {isCloudMode ? 'Registros en Firebase' : 'Mis fichas de búsqueda (en este dispositivo)'}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#5C5A55]">
                    {isCloudMode
                      ? 'Datos privados de tu cuenta autenticada; no son un registro nacional compartido.'
                      : 'Datos guardados únicamente en este dispositivo. No se publican ni se comparten con otras familias.'}
                  </p>
                </div>
                {isCloudMode && activePersons.length === 0 && (
                  <button
                    type="button"
                    onClick={() => void handleSeedDemoIntoCloud()}
                    disabled={savingPerson}
                    className="rounded-md border border-[#1B3B5F] px-3 py-1.5 text-xs font-medium text-[#1B3B5F] hover:bg-[#EBF0F5] cursor-pointer whitespace-nowrap"
                  >
                    Cargar 2 ejemplos sintéticos
                  </button>
                )}
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  type="search"
                  value={personSearch}
                  onChange={(e) => setPersonSearch(e.target.value)}
                  placeholder="Buscar por nombre, municipio, estado o referencia"
                  aria-label="Buscar en mis registros"
                  className="min-h-11 min-w-0 flex-1 rounded-md border border-[#CFC9BC] px-3 text-sm focus:border-[#1B3B5F] focus:outline-none"
                />
                <button type="button" onClick={exportPersonsCsv} disabled={filteredPersons.length === 0} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#1B3B5F] px-3 text-xs font-semibold text-[#1B3B5F] disabled:opacity-40">
                  <Download className="h-4 w-4" /> Exportar CSV
                </button>
              </div>
              <p className="mt-2 text-xs text-[#5C5A55]">{filteredPersons.length} de {activePersons.length} registros · La exportación incluye solo los resultados visibles de tu espacio.</p>
              {isCloudMode && loadingCloud ? (
                <p className="mt-6 text-sm text-[#5C5A55]">Cargando registros privados…</p>
              ) : activePersons.length === 0 ? (
                <p className="mt-6 text-sm text-[#5C5A55]">
                  Aún no hay registros. Agrega una ficha real o importa información pública que tengas autorización para utilizar.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-xs">
                    <thead className="border-b border-[#DED9CE] bg-[#EFECE6]/60 text-[#5C5A55]">
                      <tr>
                        <th className="px-3 py-2.5 font-medium">Entrada / Normalizado</th>
                        <th className="px-3 py-2.5 font-medium">Fecha ISO</th>
                        <th className="px-3 py-2.5 font-medium">Ubicación</th>
                        <th className="px-3 py-2.5 font-medium">Estado</th>
                        <th className="px-3 py-2.5 font-medium text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE5DC]">
                      {filteredPersons.map((p) => (
                        <tr key={p.id} className={p.status === 'archivado' ? 'opacity-65' : ''}>
                          <td className="px-3 py-3 align-top">
                            <p className="font-medium text-[#1B1E23]">{p.rawName}</p>
                            <p className="mt-0.5 font-mono text-[11px] text-[#1B3B5F]">
                              {p.normalizedName}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#5C5A55]">
                              Ref: {p.sourceRef} · {p.nameTokens.length} tokens
                            </p>
                          </td>
                          <td className="px-3 py-3 align-top whitespace-nowrap">
                            <p className="font-mono tabular-nums text-[#1B1E23]">
                              {p.eventDate || '—'}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#5C5A55]">
                              {PRECISION_LABELS[p.datePrecision]}
                            </p>
                          </td>
                          <td className="px-3 py-3 align-top">
                            <p className="text-[#1B1E23]">
                              {p.municipality}, {p.state}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-[#5C5A55]">
                              {p.normalizedLocation}
                            </p>
                          </td>
                          <td className="px-3 py-3 align-top whitespace-nowrap font-medium text-[#43423E]">
                            {STATUS_LABELS[p.status]}
                          </td>
                          <td className="px-3 py-3 align-top text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              {p.status === 'en_revision' && (
                                <button
                                  type="button"
                                  onClick={() => void handlePersonStatusChange(p.id, 'validado')}
                                  title="Marcar como validado"
                                  className="rounded px-2 py-1 text-[11px] font-medium text-[#2F523E] hover:bg-[#EAF1ED] cursor-pointer"
                                >
                                  Validar
                                </button>
                              )}
                              {p.status !== 'archivado' && (
                                <button
                                  type="button"
                                  onClick={() => void handlePersonStatusChange(p.id, 'archivado')}
                                  title="Archivar (bloquea ediciones)"
                                  aria-label={`Archivar ${p.rawName}`}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded text-[#5C5A55] hover:bg-[#EFECE6] hover:text-[#1B3B5F] cursor-pointer"
                                >
                                  <Archive className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => void handleDeletePerson(p.id)}
                                title="Eliminar"
                                aria-label={`Eliminar ${p.rawName}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded text-[#5C5A55] hover:bg-[#F7ECE8] hover:text-[#9A3F20] cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Cola de revisión humana */}
        {tab === 'reviews' && (
          <div className="space-y-8">
            {reviewFeedback && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-md border border-[#B8D0C2] bg-[#EAF1ED] p-3.5 text-xs text-[#1E3B2B]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2F523E]" />
                <span>{reviewFeedback}</span>
              </div>
            )}

            <div className="rounded-lg border border-[#DED9CE] bg-white p-6">
              <h2 className="font-serif text-xl font-medium text-[#1B1E23]">
                Coincidencias sugeridas por algoritmo local (cero créditos)
              </h2>
              <p className="mt-1 text-xs text-[#5C5A55]">
                Ningún registro se fusiona automáticamente. Envía un par a revisión para registrar una decisión humana explícita y una nota de trazabilidad.
              </p>

              {candidatePairs.length === 0 ? (
                <p className="mt-5 text-sm text-[#5C5A55]">
                  No se detectan pares con similitud suficiente (umbral ≥ 52/100) entre los registros actuales.
                </p>
              ) : (
                <ul className="mt-5 divide-y divide-[#EAE5DC] border-y border-[#EAE5DC]">
                  {candidatePairs.map((pair) => {
                    const existingReview = reviewByPairKey.get(pair.key);
                    return (
                      <li
                        key={pair.key}
                        className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-start"
                      >
                        <div>
                          <p className="font-mono text-xs font-semibold tabular-nums text-[#1B3B5F]">
                            Similitud referencial: {pair.similarityScore} / 100
                          </p>
                          <p className="mt-1 text-sm font-medium text-[#1B1E23]">
                            {pair.recordAName} <span className="text-[#5C5A55]">↔</span>{' '}
                            {pair.recordBName}
                          </p>
                          <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#5C5A55]">
                            {pair.matchReasons.map((reason) => (
                              <li key={reason}>· {reason}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="shrink-0">
                          {existingReview ? (
                            <span className="text-xs font-medium text-[#2F523E]">
                              {DECISION_LABELS[existingReview.decision]}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleQueuePair(pair)}
                              className="inline-flex min-h-[38px] items-center justify-center rounded-md border border-[#1B3B5F] px-3.5 py-1.5 text-xs font-medium text-[#1B3B5F] hover:bg-[#EBF0F5] cursor-pointer whitespace-nowrap"
                            >
                              Enviar a cola humana
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="rounded-lg border border-[#DED9CE] bg-white p-6">
              <h2 className="font-serif text-xl font-medium text-[#1B1E23]">
                Cola de decisiones humanas ({activeReviews.length})
              </h2>
              <p className="mt-1 text-xs text-[#5C5A55]">
                Una vez confirmada o descartada, la decisión queda bloqueada para preservar la integridad del historial.
              </p>

              {activeReviews.length === 0 ? (
                <p className="mt-5 text-sm text-[#5C5A55]">
                  Tu cola de revisión aún está vacía. Selecciona un par sugerido arriba para iniciar su evaluación humana.
                </p>
              ) : (
                <ul className="mt-5 space-y-4">
                  {activeReviews.map((rev) => {
                    const locked = rev.decision !== 'pendiente';
                    return (
                      <li
                        key={rev.id}
                        className="rounded-md border border-[#DED9CE] bg-[#FAF8F4] p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-mono text-xs tabular-nums text-[#5C5A55]">
                              {rev.similarityScore}/100 · {rev.createdAtLabel} ·{' '}
                              <span
                                className={
                                  rev.decision === 'confirmado_duplicado'
                                    ? 'font-semibold text-[#1B3B5F]'
                                    : rev.decision === 'descartado'
                                    ? 'font-semibold text-[#5C5A55]'
                                    : 'font-semibold text-[#9A3F20]'
                                }
                              >
                                {DECISION_LABELS[rev.decision]}
                              </span>
                            </p>
                            <p className="mt-1 text-sm font-semibold text-[#1B1E23]">
                              {rev.recordAName} ↔ {rev.recordBName}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeleteReview(rev.id)}
                            aria-label={`Eliminar revisión de ${rev.recordAName}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded text-[#5C5A55] hover:bg-[#F7ECE8] hover:text-[#9A3F20] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {locked ? (
                          <p className="mt-2.5 text-xs text-[#43423E]">
                            <strong>Nota de revisión:</strong>{' '}
                            {rev.reviewerNote || 'Sin observación adicional.'}
                          </p>
                        ) : (
                          <div className="mt-3 space-y-3">
                            <input
                              type="text"
                              maxLength={500}
                              value={noteDrafts[rev.id] ?? ''}
                              onChange={(e) =>
                                setNoteDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                              }
                              placeholder="Observación humana (ej. coincide fecha y boletín estatal)"
                              className="w-full rounded-md border border-[#CFC9BC] bg-white px-3 py-2 text-xs text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                            />
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleResolveReview(rev.id, 'confirmado_duplicado')
                                }
                                className="inline-flex min-h-[38px] items-center rounded-md bg-[#1B3B5F] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#132B47] cursor-pointer"
                              >
                                Confirmar duplicado
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleResolveReview(rev.id, 'descartado')}
                                className="inline-flex min-h-[38px] items-center rounded-md border border-[#CFC9BC] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1B1E23] hover:bg-[#EFECE6] cursor-pointer"
                              >
                                Descartar (registros distintos)
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Recepción confidencial (NO pública) */}
        {tab === 'confidential' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="space-y-6 lg:col-span-7">
              <div className="rounded-lg border border-[#DED9CE] bg-white p-6">
                <div className="flex items-start gap-2.5">
                  <Lock className="mt-1 h-4 w-4 shrink-0 text-[#9A3F20]" />
                  <div>
                    <h2 className="font-serif text-xl font-medium text-[#1B1E23]">
                      Canal privado de seguimiento (no es un tablero público)
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#5C5A55]">
                      Ninguna nota guardada aquí aparece en mapas ni listas públicas. Se rechaza cualquier coordenada GPS para proteger a familias, testigos y evidencias; utiliza este espacio únicamente para llevar control de qué referencias ya fueron canalizadas ante autoridades.
                    </p>
                  </div>
                </div>

                <form onSubmit={(e) => void handleSaveTip(e)} noValidate className="mt-6 space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="tip-state" className="block text-sm font-medium text-[#1B1E23]">
                        Entidad general
                      </label>
                      <select
                        id="tip-state"
                        value={tipState}
                        onChange={(e) => setTipState(e.target.value)}
                        className="mt-1.5 w-full rounded-md border border-[#CFC9BC] bg-white px-3 py-2.5 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                      >
                        {MEXICO_STATES.map((st) => (
                          <option key={st.code} value={st.name}>
                            {st.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="tip-municipality" className="block text-sm font-medium text-[#1B1E23]">
                        Municipio <span className="text-[#9A3F20]">*</span>
                      </label>
                      <input
                        id="tip-municipality"
                        type="text"
                        maxLength={80}
                        value={tipMunicipality}
                        onChange={(e) => setTipMunicipality(e.target.value)}
                        placeholder="Solo municipio general"
                        className="mt-1.5 w-full rounded-md border border-[#CFC9BC] px-3 py-2.5 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="tip-source-type" className="block text-sm font-medium text-[#1B1E23]">
                      Tipo de referencia
                    </label>
                    <select
                      id="tip-source-type"
                      value={tipSourceType}
                      onChange={(e) => setTipSourceType(e.target.value as CloudTipSourceType)}
                      className="mt-1.5 w-full rounded-md border border-[#CFC9BC] bg-white px-3 py-2.5 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                    >
                      {Object.entries(SOURCE_TYPE_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="tip-summary" className="block text-sm font-medium text-[#1B1E23]">
                      Resumen sin coordenadas ni datos personales <span className="text-[#9A3F20]">*</span>
                    </label>
                    <textarea
                      id="tip-summary"
                      rows={4}
                      maxLength={600}
                      value={tipSummary}
                      onChange={(e) => setTipSummary(e.target.value)}
                      placeholder="Ej. Referencia recibida en mesa documental sobre zona rural del municipio; pendiente canalizar copia a comisión estatal y fiscalía."
                      className="mt-1.5 w-full rounded-md border border-[#CFC9BC] px-3.5 py-2.5 text-sm text-[#1B1E23] focus:border-[#1B3B5F] focus:outline-none focus:ring-1 focus:ring-[#1B3B5F]"
                    />
                  </div>

                  {tipSensitiveWarnings.length > 0 && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-md border border-[#D9B6A8] bg-[#F7ECE8] p-3 text-xs text-[#7A2F16]"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <ul className="space-y-1">
                        {tipSensitiveWarnings.map((w) => (
                          <li key={w}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {tipError && (
                    <p role="alert" className="text-xs font-medium text-[#9A3F20]">
                      {tipError}
                    </p>
                  )}

                  {tipFeedback && (
                    <div
                      role="status"
                      className="flex items-start gap-2 rounded-md border border-[#B8D0C2] bg-[#EAF1ED] p-3 text-xs text-[#1E3B2B]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2F523E]" />
                      <span>{tipFeedback}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={savingTip}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-[#1B3B5F] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#132B47] disabled:opacity-50 cursor-pointer"
                  >
                    {savingTip
                      ? 'Resguardando…'
                      : isCloudMode
                      ? 'Guardar nota privada en Firebase'
                      : 'Guardar nota privada local'}
                  </button>
                </form>
              </div>

              <div className="rounded-lg border border-[#DED9CE] bg-white p-6">
                <h3 className="font-serif text-lg font-medium text-[#1B1E23]">
                  Notas confidenciales registradas ({activeTips.length})
                </h3>
                {activeTips.length === 0 ? (
                  <p className="mt-3 text-sm text-[#5C5A55]">
                    No hay notas confidenciales guardadas. Cualquier registro permanece estrictamente privado para tu cuenta o navegador.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-[#EAE5DC]">
                    {activeTips.map((tip) => (
                      <li key={tip.id} className="py-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-mono text-xs text-[#1B3B5F]">
                              {tip.referenceCode} ·{' '}
                              {tip.verificationStatus === 'canalizado_oficial'
                                ? 'Canalizado por vía oficial'
                                : 'Pendiente de canalización'}
                            </p>
                            <p className="mt-1 text-xs font-medium text-[#5C5A55]">
                              {tip.municipality}, {tip.state} · {SOURCE_TYPE_LABELS[tip.sourceType]}
                            </p>
                            <p className="mt-1.5 text-sm leading-relaxed text-[#1B1E23]">
                              {tip.summary}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {tip.verificationStatus === 'pendiente_canalizacion' && (
                              <button
                                type="button"
                                onClick={() => void handleMarkTipChanneled(tip.id)}
                                className="rounded border border-[#2F523E] px-2.5 py-1 text-[11px] font-medium text-[#2F523E] hover:bg-[#EAF1ED] cursor-pointer whitespace-nowrap"
                              >
                                Marcar canalizado
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleDeleteTip(tip.id)}
                              aria-label={`Eliminar nota ${tip.referenceCode}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded text-[#5C5A55] hover:bg-[#F7ECE8] hover:text-[#9A3F20] cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <aside className="space-y-4 lg:col-span-5">
              <div className="rounded-lg border border-[#1B3B5F] bg-[#1B3B5F] p-6 text-white">
                <p className="text-xs opacity-85">Canales oficiales para reportes reales</p>
                <h3 className="mt-2 font-serif text-xl font-medium">
                  Reporta directamente ante autoridades protegidas
                </h3>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-md bg-white/10 p-3.5">
                    <p className="text-xs opacity-85">Emergencias</p>
                    <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">911</p>
                  </div>
                  <div className="rounded-md bg-white/10 p-3.5">
                    <p className="text-xs opacity-85">Denuncia anónima</p>
                    <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">089</p>
                  </div>
                </div>
                <a
                  href="https://cnbreporteinicial.segob.gob.mx/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex min-h-[42px] w-full items-center justify-between rounded-md bg-white px-4 py-2 text-sm font-medium text-[#1B3B5F] hover:bg-[#EFECE6]"
                >
                  Reporte Inicial CNB
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>

              <div className="rounded-lg border border-[#DED9CE] bg-[#EFECE6]/70 p-5 text-xs leading-relaxed text-[#43423E]">
                <p className="font-semibold text-[#1B1E23]">Por qué nunca publicamos ubicaciones sensibles</p>
                <ul className="mt-2.5 space-y-2">
                  <li>· Un rumor en redes o cambio satelital no confirma una fosa clandestina.</li>
                  <li>· Divulgar coordenadas puede poner en peligro físico a familias o testigos.</li>
                  <li>· La intervención sin peritaje altera indicios clave para identificación forense.</li>
                </ul>
              </div>
            </aside>
          </div>
        )}

        {/* TAB 4: Esquema BD y Next.js */}
        {tab === 'schema' && (
          <div className="space-y-8">
            <div className="rounded-lg border border-[#DED9CE] bg-white p-6">
              <h2 className="font-serif text-xl font-medium text-[#1B1E23]">
                Colecciones activas en Firebase Firestore (6 rutas)
              </h2>
              <p className="mt-1 text-xs text-[#5C5A55]">
                Sincronizadas con <span className="font-mono">firebase-blueprint.json</span> y protegidas con reglas estrictas de propietario verificado en <span className="font-mono">firestore.rules</span>.
              </p>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead className="border-b border-[#DED9CE] bg-[#EFECE6]/60 text-[#5C5A55]">
                    <tr>
                      <th className="px-3 py-2.5 font-medium">Ruta Firestore</th>
                      <th className="px-3 py-2.5 font-medium">Entidad</th>
                      <th className="px-3 py-2.5 font-medium">Acceso</th>
                      <th className="px-3 py-2.5 font-medium">Propósito</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE5DC]">
                    {FIRESTORE_COLLECTIONS.map((col) => (
                      <tr key={col.path}>
                        <td className="px-3 py-3 font-mono text-[11px] text-[#1B3B5F]">
                          {col.path}
                        </td>
                        <td className="px-3 py-3 font-medium text-[#1B1E23]">{col.entity}</td>
                        <td className="px-3 py-3 text-[#43423E]">{col.access}</td>
                        <td className="px-3 py-3 text-[#5C5A55]">{col.purpose}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-lg border border-[#DED9CE] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-medium text-[#1B1E23]">
                    Esquema SQL de referencia para futura migración a Next.js + PostgreSQL/PostGIS
                  </h2>
                  <p className="mt-1 text-xs text-[#5C5A55]">
                    Esta aplicación se mantiene en React + Vite + Express + Firebase para preservar su funcionamiento actual; este SQL documenta el modelo equivalente con índices <span className="font-mono">pg_trgm</span> y tabla privada separada.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopySql()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#1B3B5F] px-3.5 py-1.5 text-xs font-medium text-[#1B3B5F] hover:bg-[#EBF0F5] cursor-pointer whitespace-nowrap"
                >
                  {sqlCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {sqlCopied ? 'SQL copiado' : 'Copiar SQL'}
                </button>
              </div>

              <pre className="mt-5 overflow-x-auto rounded-md border border-[#DED9CE] bg-[#1B1E23] p-4 font-mono text-xs leading-relaxed text-[#EFECE6]">
                <code>{NEXTJS_POSTGIS_SQL_REFERENCE}</code>
              </pre>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
