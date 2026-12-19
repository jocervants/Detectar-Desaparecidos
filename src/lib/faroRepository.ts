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
