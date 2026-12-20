import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Synchronized verbatim with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  idMaxLength: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  displayNameMaxLength: 100,
  folioPattern: /^BORR-[A-Z]{2}-[A-Z0-9]{4}-[0-9]{3}$/,
  folioMaxLength: 32,
  aliasTitleMinLength: 3,
  aliasTitleMaxLength: 120,
  stateMaxLength: 40,
  municipalityMaxLength: 80,
  datePattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  documentsMaxCount: 6,
  documentItemMaxLength: 100,
  notesMaxLength: 1000,
  analysisTitleMaxLength: 120,
  analysisSummaryMaxLength: 600,
  analysisFieldMaxLength: 120,
  personNameMinLength: 2,
  personNameMaxLength: 120,
  personTokensMaxCount: 8,
  personTokenMaxLength: 60,
  rawDateInputMaxLength: 40,
  normalizedLocationMaxLength: 120,
  sourceRefMinLength: 2,
  sourceRefMaxLength: 80,
  matchReasonsMaxCount: 6,
  matchReasonMaxLength: 120,
  reviewerNoteMaxLength: 500,
  protectedRefPattern: /^RESG-[A-Z]{2}-[A-Z0-9]{4}-[0-9]{3}$/,
  protectedRefMaxLength: 32,
  tipSummaryMinLength: 10,
  tipSummaryMaxLength: 600,
} as const;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionChecked = false;

export async function testConnection(): Promise<void> {
  if (connectionChecked) return;
  connectionChecked = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
