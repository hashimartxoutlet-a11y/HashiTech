import { initializeApp, type FirebaseOptions } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseAppletConfig from '../../firebase-applet-config.json';

interface ResolvedFirebaseConfig extends FirebaseOptions {
  firestoreDatabaseId?: string;
}

function isConfiguredEnvValue(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    !value.trim().startsWith('MY_')
  );
}

function resolveFirebaseConfig(): {
  config: ResolvedFirebaseConfig;
  source: 'env' | 'applet-config';
} {
  const envApiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const envAuthDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
  const envProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const envStorageBucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET;
  const envMessagingSenderId = import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID;
  const envAppId = import.meta.env.VITE_FIREBASE_APP_ID;
  const envDatabaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID;

  if (
    isConfiguredEnvValue(envApiKey) &&
    isConfiguredEnvValue(envProjectId) &&
    isConfiguredEnvValue(envAppId)
  ) {
    return {
      source: 'env',
      config: {
        apiKey: envApiKey.trim(),
        authDomain: isConfiguredEnvValue(envAuthDomain)
          ? envAuthDomain.trim()
          : `${envProjectId.trim()}.firebaseapp.com`,
        projectId: envProjectId.trim(),
        storageBucket: isConfiguredEnvValue(envStorageBucket)
          ? envStorageBucket.trim()
          : `${envProjectId.trim()}.firebasestorage.app`,
        messagingSenderId: isConfiguredEnvValue(envMessagingSenderId)
          ? envMessagingSenderId.trim()
          : undefined,
        appId: envAppId.trim(),
        firestoreDatabaseId: isConfiguredEnvValue(envDatabaseId)
          ? envDatabaseId.trim()
          : undefined,
      },
    };
  }

  return {
    source: 'applet-config',
    config: {
      apiKey: firebaseAppletConfig.apiKey,
      authDomain: firebaseAppletConfig.authDomain,
      projectId: firebaseAppletConfig.projectId,
      storageBucket: firebaseAppletConfig.storageBucket,
      messagingSenderId: firebaseAppletConfig.messagingSenderId,
      appId: firebaseAppletConfig.appId,
      firestoreDatabaseId: firebaseAppletConfig.firestoreDatabaseId || undefined,
    },
  };
}

const resolved = resolveFirebaseConfig();
export const firebaseConfigSource = resolved.source;
export const firebaseProjectId = resolved.config.projectId ?? '';

export const app = initializeApp(resolved.config);
export const auth = getAuth(app);
export const db = resolved.config.firestoreDatabaseId
  ? getFirestore(app, resolved.config.firestoreDatabaseId)
  : getFirestore(app);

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

async function testConnection(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
