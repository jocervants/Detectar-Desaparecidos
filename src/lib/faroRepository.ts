import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  BLUEPRINT_LIMITS,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

export interface CloudChecklistDraft {
  id: string;
  ownerId: string;
  folio: string;
  aliasTitle: string;
  state: string;
  municipality: string;
  approximateDate: string;
  documentsReady: string[];
  notes: string;
  status: 'active' | 'archived';
  createdAtLabel: string;
  createdAtMs: number;
}

export interface CloudDocumentAnalysis {
  id: string;
  ownerId: string;
  title: string;
  resumen: string;
  nombreReferencia: string;
  fechaReferencia: string;
  entidadMunicipio: string;
  fuenteOCanal: string;
  inconsistenciasCount: number;
  createdAtLabel: string;
  createdAtMs: number;
}

function formatTs(ts: unknown): { label: string; ms: number } {
  if (ts && typeof (ts as Timestamp).toDate === 'function') {
    const d = (ts as Timestamp).toDate();
    return {
      ms: d.getTime(),
      label: d.toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
    };
  }
  return { ms: Date.now(), label: 'Reciente' };
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, BLUEPRINT_LIMITS.idMaxLength);
}

export async function ensureUserProfile(uid: string, displayName: string): Promise<void> {
  const path = `users/${uid}`;
  const cleanName = (displayName.trim() || 'Usuario FARO').slice(
    0,
    BLUEPRINT_LIMITS.displayNameMaxLength
  );
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        displayName: cleanName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchChecklistDrafts(uid: string): Promise<CloudChecklistDraft[]> {
  const path = `users/${uid}/checklistDrafts`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const list: CloudChecklistDraft[] = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const ts = formatTs(data.createdAt);
      return {
        id: docSnap.id,
        ownerId: String(data.ownerId ?? uid),
        folio: String(data.folio ?? ''),
        aliasTitle: String(data.aliasTitle ?? ''),
        state: String(data.state ?? ''),
        municipality: String(data.municipality ?? ''),
        approximateDate: String(data.approximateDate ?? ''),
        documentsReady: Array.isArray(data.documentsReady)
          ? data.documentsReady.filter((x): x is string => typeof x === 'string')
          : [],
        notes: String(data.notes ?? ''),
        status: data.status === 'archived' ? 'archived' : 'active',
        createdAtLabel: ts.label,
        createdAtMs: ts.ms,
      };
    });
    return list.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createChecklistDraft(
  uid: string,
  input: {
    folio: string;
    aliasTitle: string;
    state: string;
    municipality: string;
    approximateDate: string;
    documentsReady: string[];
    notes: string;
  }
): Promise<string> {
  const draftId = sanitizeId(`draft_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`);
  const path = `users/${uid}/checklistDrafts/${draftId}`;

  const cleanDocs = input.documentsReady
    .map((d) => d.trim().slice(0, BLUEPRINT_LIMITS.documentItemMaxLength))
    .filter((d) => d.length > 0)
    .slice(0, BLUEPRINT_LIMITS.documentsMaxCount);

  try {
    await setDoc(doc(db, 'users', uid, 'checklistDrafts', draftId), {
      ownerId: uid,
      folio: input.folio.slice(0, BLUEPRINT_LIMITS.folioMaxLength),
      aliasTitle: input.aliasTitle.trim().slice(0, BLUEPRINT_LIMITS.aliasTitleMaxLength),
      state: input.state.trim().slice(0, BLUEPRINT_LIMITS.stateMaxLength),
      municipality: input.municipality.trim().slice(0, BLUEPRINT_LIMITS.municipalityMaxLength),
      approximateDate: input.approximateDate.trim().slice(0, 10),
      documentsReady: cleanDocs,
      notes: input.notes.trim().slice(0, BLUEPRINT_LIMITS.notesMaxLength),
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return draftId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function archiveChecklistDraft(uid: string, draftId: string): Promise<void> {
  const path = `users/${uid}/checklistDrafts/${draftId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'checklistDrafts', draftId), {
      status: 'archived',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeChecklistDraft(uid: string, draftId: string): Promise<void> {
  const path = `users/${uid}/checklistDrafts/${draftId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'checklistDrafts', draftId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchDocumentAnalyses(uid: string): Promise<CloudDocumentAnalysis[]> {
  const path = `users/${uid}/documentAnalyses`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    const list: CloudDocumentAnalysis[] = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const ts = formatTs(data.createdAt);
      return {
        id: docSnap.id,
        ownerId: String(data.ownerId ?? uid),
        title: String(data.title ?? ''),
        resumen: String(data.resumen ?? ''),
        nombreReferencia: String(data.nombreReferencia ?? 'No especificado'),
        fechaReferencia: String(data.fechaReferencia ?? 'No especificado'),
        entidadMunicipio: String(data.entidadMunicipio ?? 'No especificado'),
        fuenteOCanal: String(data.fuenteOCanal ?? 'No especificado'),
        inconsistenciasCount: Number(data.inconsistenciasCount ?? 0),
        createdAtLabel: ts.label,
        createdAtMs: ts.ms,
      };
    });
    return list.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createDocumentAnalysis(
  uid: string,
  input: {
    title: string;
    resumen: string;
    nombreReferencia: string;
    fechaReferencia: string;
    entidadMunicipio: string;
    fuenteOCanal: string;
    inconsistenciasCount: number;
  }
): Promise<string> {
  const analysisId = sanitizeId(`ana_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`);
  const path = `users/${uid}/documentAnalyses/${analysisId}`;

  try {
    await setDoc(doc(db, 'users', uid, 'documentAnalyses', analysisId), {
      ownerId: uid,
      title: input.title.trim().slice(0, BLUEPRINT_LIMITS.analysisTitleMaxLength),
      resumen: input.resumen.trim().slice(0, BLUEPRINT_LIMITS.analysisSummaryMaxLength),
      nombreReferencia: input.nombreReferencia
        .trim()
        .slice(0, BLUEPRINT_LIMITS.analysisFieldMaxLength),
      fechaReferencia: input.fechaReferencia
        .trim()
        .slice(0, BLUEPRINT_LIMITS.analysisFieldMaxLength),
      entidadMunicipio: input.entidadMunicipio
        .trim()
        .slice(0, BLUEPRINT_LIMITS.analysisFieldMaxLength),
      fuenteOCanal: input.fuenteOCanal
        .trim()
        .slice(0, BLUEPRINT_LIMITS.analysisFieldMaxLength),
      inconsistenciasCount: Math.max(0, Math.min(50, Math.round(input.inconsistenciasCount))),
      createdAt: serverTimestamp(),
    });
    return analysisId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeDocumentAnalysis(uid: string, analysisId: string): Promise<void> {
  const path = `users/${uid}/documentAnalyses/${analysisId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'documentAnalyses', analysisId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export type CloudDatePrecision = 'exacta' | 'aproximada' | 'sin_fecha';
export type CloudPersonStatus = 'en_revision' | 'validado' | 'archivado';
export type CloudReviewDecision = 'pendiente' | 'confirmado_duplicado' | 'descartado';
export type CloudTipSourceType =
  | 'referencia_documental'
  | 'nota_publica'
  | 'testimonio_para_canalizar';
export type CloudTipStatus = 'pendiente_canalizacion' | 'canalizado_oficial';

export interface CloudNormalizedPerson {
  id: string;
  ownerId: string;
  rawName: string;
  normalizedName: string;
  nameTokens: string[];
  rawDateInput: string;
  eventDate: string;
  datePrecision: CloudDatePrecision;
  state: string;
  municipality: string;
  normalizedLocation: string;
  sourceRef: string;
  status: CloudPersonStatus;
  createdAtLabel: string;
  createdAtMs: number;
}

export interface CloudDuplicateReview {
  id: string;
  ownerId: string;
  recordAId: string;
  recordBId: string;
  recordAName: string;
  recordBName: string;
  similarityScore: number;
  matchReasons: string[];
  decision: CloudReviewDecision;
  reviewerNote: string;
  createdAtLabel: string;
  createdAtMs: number;
}

export interface CloudProtectedTip {
  id: string;
  ownerId: string;
  referenceCode: string;
  state: string;
  municipality: string;
  sourceType: CloudTipSourceType;
  summary: string;
  verificationStatus: CloudTipStatus;
  createdAtLabel: string;
  createdAtMs: number;
}

export async function fetchNormalizedPersons(uid: string): Promise<CloudNormalizedPerson[]> {
  const path = `users/${uid}/normalizedPersons`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const list: CloudNormalizedPerson[] = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const ts = formatTs(data.createdAt);
      const precision: CloudDatePrecision =
        data.datePrecision === 'exacta' || data.datePrecision === 'aproximada'
          ? data.datePrecision
          : 'sin_fecha';
      const status: CloudPersonStatus =
        data.status === 'validado' || data.status === 'archivado'
          ? data.status
          : 'en_revision';
      return {
        id: docSnap.id,
        ownerId: String(data.ownerId ?? uid),
        rawName: String(data.rawName ?? ''),
        normalizedName: String(data.normalizedName ?? ''),
        nameTokens: Array.isArray(data.nameTokens)
          ? data.nameTokens.filter((x): x is string => typeof x === 'string')
          : [],
        rawDateInput: String(data.rawDateInput ?? ''),
        eventDate: String(data.eventDate ?? ''),
        datePrecision: precision,
        state: String(data.state ?? ''),
        municipality: String(data.municipality ?? ''),
        normalizedLocation: String(data.normalizedLocation ?? ''),
        sourceRef: String(data.sourceRef ?? ''),
        status,
        createdAtLabel: ts.label,
        createdAtMs: ts.ms,
      };
    });
    return list.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createNormalizedPerson(
  uid: string,
  input: {
    rawName: string;
    normalizedName: string;
    nameTokens: string[];
    rawDateInput: string;
    eventDate: string;
    datePrecision: CloudDatePrecision;
    state: string;
    municipality: string;
    normalizedLocation: string;
    sourceRef: string;
  }
): Promise<string> {
  const personId = sanitizeId(`per_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`);
  const path = `users/${uid}/normalizedPersons/${personId}`;

  const cleanTokens = input.nameTokens
    .map((t) => t.trim().slice(0, BLUEPRINT_LIMITS.personTokenMaxLength))
    .filter((t) => t.length > 0)
    .slice(0, BLUEPRINT_LIMITS.personTokensMaxCount);

  const safeDate = BLUEPRINT_LIMITS.datePattern.test(input.eventDate) ? input.eventDate : '';

  try {
    await setDoc(doc(db, 'users', uid, 'normalizedPersons', personId), {
      ownerId: uid,
      rawName: input.rawName.trim().slice(0, BLUEPRINT_LIMITS.personNameMaxLength),
      normalizedName: input.normalizedName.trim().slice(0, BLUEPRINT_LIMITS.personNameMaxLength),
      nameTokens: cleanTokens.length > 0 ? cleanTokens : ['sin'],
      rawDateInput: input.rawDateInput.trim().slice(0, BLUEPRINT_LIMITS.rawDateInputMaxLength),
      eventDate: safeDate,
      datePrecision: input.datePrecision,
      state: input.state.trim().slice(0, BLUEPRINT_LIMITS.stateMaxLength),
      municipality: input.municipality.trim().slice(0, BLUEPRINT_LIMITS.municipalityMaxLength),
      normalizedLocation: input.normalizedLocation
        .trim()
        .slice(0, BLUEPRINT_LIMITS.normalizedLocationMaxLength),
      sourceRef: input.sourceRef.trim().slice(0, BLUEPRINT_LIMITS.sourceRefMaxLength),
      status: 'en_revision',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return personId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateNormalizedPersonStatus(
  uid: string,
  personId: string,
  nextStatus: CloudPersonStatus
): Promise<void> {
  const path = `users/${uid}/normalizedPersons/${personId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'normalizedPersons', personId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeNormalizedPerson(uid: string, personId: string): Promise<void> {
  const path = `users/${uid}/normalizedPersons/${personId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'normalizedPersons', personId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchDuplicateReviews(uid: string): Promise<CloudDuplicateReview[]> {
  const path = `users/${uid}/duplicateReviews`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const list: CloudDuplicateReview[] = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const ts = formatTs(data.createdAt);
      const decision: CloudReviewDecision =
        data.decision === 'confirmado_duplicado' || data.decision === 'descartado'
          ? data.decision
          : 'pendiente';
      return {
        id: docSnap.id,
        ownerId: String(data.ownerId ?? uid),
        recordAId: String(data.recordAId ?? ''),
        recordBId: String(data.recordBId ?? ''),
        recordAName: String(data.recordAName ?? ''),
        recordBName: String(data.recordBName ?? ''),
        similarityScore: Number(data.similarityScore ?? 0),
        matchReasons: Array.isArray(data.matchReasons)
          ? data.matchReasons.filter((x): x is string => typeof x === 'string')
          : [],
        decision,
        reviewerNote: String(data.reviewerNote ?? ''),
        createdAtLabel: ts.label,
        createdAtMs: ts.ms,
      };
    });
    return list.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createDuplicateReview(
  uid: string,
  input: {
    recordAId: string;
    recordBId: string;
    recordAName: string;
    recordBName: string;
    similarityScore: number;
    matchReasons: string[];
  }
): Promise<string> {
  const reviewId = sanitizeId(`rev_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`);
  const path = `users/${uid}/duplicateReviews/${reviewId}`;
  const cleanReasons = input.matchReasons
    .map((r) => r.trim().slice(0, BLUEPRINT_LIMITS.matchReasonMaxLength))
    .filter((r) => r.length > 0)
    .slice(0, BLUEPRINT_LIMITS.matchReasonsMaxCount);

  try {
    await setDoc(doc(db, 'users', uid, 'duplicateReviews', reviewId), {
      ownerId: uid,
      recordAId: sanitizeId(input.recordAId),
      recordBId: sanitizeId(input.recordBId),
      recordAName: input.recordAName.trim().slice(0, BLUEPRINT_LIMITS.personNameMaxLength),
      recordBName: input.recordBName.trim().slice(0, BLUEPRINT_LIMITS.personNameMaxLength),
      similarityScore: Math.max(0, Math.min(100, Math.round(input.similarityScore))),
      matchReasons: cleanReasons,
      decision: 'pendiente',
      reviewerNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reviewId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function resolveDuplicateReview(
  uid: string,
  reviewId: string,
  decision: 'confirmado_duplicado' | 'descartado',
  reviewerNote: string
): Promise<void> {
  const path = `users/${uid}/duplicateReviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'duplicateReviews', reviewId), {
      decision,
      reviewerNote: reviewerNote.trim().slice(0, BLUEPRINT_LIMITS.reviewerNoteMaxLength),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeDuplicateReview(uid: string, reviewId: string): Promise<void> {
  const path = `users/${uid}/duplicateReviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'duplicateReviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchProtectedTips(uid: string): Promise<CloudProtectedTip[]> {
  const path = `users/${uid}/protectedTips`;
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const list: CloudProtectedTip[] = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const ts = formatTs(data.createdAt);
      const sourceType: CloudTipSourceType =
        data.sourceType === 'nota_publica' || data.sourceType === 'testimonio_para_canalizar'
          ? data.sourceType
          : 'referencia_documental';
      const verificationStatus: CloudTipStatus =
        data.verificationStatus === 'canalizado_oficial'
          ? 'canalizado_oficial'
          : 'pendiente_canalizacion';
      return {
        id: docSnap.id,
        ownerId: String(data.ownerId ?? uid),
        referenceCode: String(data.referenceCode ?? ''),
        state: String(data.state ?? ''),
        municipality: String(data.municipality ?? ''),
        sourceType,
        summary: String(data.summary ?? ''),
        verificationStatus,
        createdAtLabel: ts.label,
        createdAtMs: ts.ms,
      };
    });
    return list.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createProtectedTip(
  uid: string,
  input: {
    referenceCode: string;
    state: string;
    municipality: string;
    sourceType: CloudTipSourceType;
    summary: string;
  }
): Promise<string> {
  const tipId = sanitizeId(`tip_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`);
  const path = `users/${uid}/protectedTips/${tipId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'protectedTips', tipId), {
      ownerId: uid,
      referenceCode: input.referenceCode.slice(0, BLUEPRINT_LIMITS.protectedRefMaxLength),
      state: input.state.trim().slice(0, BLUEPRINT_LIMITS.stateMaxLength),
      municipality: input.municipality.trim().slice(0, BLUEPRINT_LIMITS.municipalityMaxLength),
      sourceType: input.sourceType,
      summary: input.summary.trim().slice(0, BLUEPRINT_LIMITS.tipSummaryMaxLength),
      verificationStatus: 'pendiente_canalizacion',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return tipId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markProtectedTipChanneled(uid: string, tipId: string): Promise<void> {
  const path = `users/${uid}/protectedTips/${tipId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'protectedTips', tipId), {
      verificationStatus: 'canalizado_oficial',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeProtectedTip(uid: string, tipId: string): Promise<void> {
  const path = `users/${uid}/protectedTips/${tipId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'protectedTips', tipId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
