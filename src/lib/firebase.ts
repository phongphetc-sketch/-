import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';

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

interface EnvConfigResult {
  isConfigured: boolean;
  missingKeys: string[];
  config: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
  };
  databaseId?: string;
}

function cleanEnvValue(raw: unknown): string {
  const val = typeof raw === 'string' ? raw.trim() : '';
  return val.startsWith('MY_') ? '' : val;
}

function readFirebaseEnv(): EnvConfigResult {
  const apiKey = cleanEnvValue(import.meta.env.VITE_FIREBASE_API_KEY);
  const authDomain = cleanEnvValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN);
  const projectId = cleanEnvValue(import.meta.env.VITE_FIREBASE_PROJECT_ID);
  const storageBucket = cleanEnvValue(
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET
  );
  const messagingSenderId = cleanEnvValue(
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID
  );
  const appId = cleanEnvValue(import.meta.env.VITE_FIREBASE_APP_ID);
  const databaseId = cleanEnvValue(import.meta.env.VITE_FIREBASE_DATABASE_ID);

  const requiredPairs: [string, string][] = [
    ['VITE_FIREBASE_API_KEY', apiKey],
    ['VITE_FIREBASE_AUTH_DOMAIN', authDomain],
    ['VITE_FIREBASE_PROJECT_ID', projectId],
    ['VITE_FIREBASE_APP_ID', appId],
  ];

  const missingKeys = requiredPairs
    .filter(([, val]) => !val)
    .map(([key]) => key);

  return {
    isConfigured: missingKeys.length === 0,
    missingKeys,
    config: {
      apiKey,
      authDomain,
      projectId,
      storageBucket,
      messagingSenderId,
      appId,
    },
    databaseId: databaseId || undefined,
  };
}

const envResult = readFirebaseEnv();

export const isFirebaseConfigured = envResult.isConfigured;
export const missingFirebaseEnvKeys = envResult.missingKeys;

let firebaseApp: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let googleProvider: GoogleAuthProvider | null = null;

if (envResult.isConfigured) {
  firebaseApp = initializeApp(envResult.config);
  auth = getAuth(firebaseApp);
  db = envResult.databaseId
    ? getFirestore(firebaseApp, envResult.databaseId)
    : getFirestore(firebaseApp);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { firebaseApp, auth, db, googleProvider };

export async function testFirestoreConnection(): Promise<{
  reachable: boolean;
  offline: boolean;
}> {
  if (!db) {
    return { reachable: false, offline: false };
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { reachable: true, offline: false };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return { reachable: false, offline: true };
    }
    // Permission denied means Firestore server is reachable and rules are active
    return { reachable: true, offline: false };
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser ?? null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
