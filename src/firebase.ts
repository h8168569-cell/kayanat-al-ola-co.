import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  User,
  UserCredential,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function resolveAuthUserEmail(user: User | null): string {
  if (!user) return '';
  const direct = (user.email || '').trim();
  if (direct) return direct;
  const providerEmail = user.providerData?.find((p) => (p?.email || '').trim())?.email;
  return (providerEmail || '').trim();
}

export function isTrustedAuthUser(user: User | null): boolean {
  if (!user) return false;
  if (user.emailVerified) return true;
  const isMicrosoftProvider = Boolean(
    user.providerData?.some((p) => p?.providerId === 'microsoft.com')
  );
  return isMicrosoftProvider && Boolean(resolveAuthUserEmail(user));
}

export async function signInWithCompanyGoogle(
  companyEmail?: string
): Promise<UserCredential> {
  const provider = new GoogleAuthProvider();
  const cleanEmail = (companyEmail || '').trim();
  if (cleanEmail && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(cleanEmail)) {
    provider.setCustomParameters({
      login_hint: cleanEmail,
      prompt: 'select_account',
    });
  } else {
    provider.setCustomParameters({ prompt: 'select_account' });
  }
  return signInWithPopup(auth, provider);
}

export async function signInWithMicrosoft(
  companyEmail?: string
): Promise<UserCredential> {
  const provider = new OAuthProvider('microsoft.com');
  const cleanEmail = (companyEmail || '').trim();
  if (cleanEmail && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(cleanEmail)) {
    provider.setCustomParameters({
      login_hint: cleanEmail,
      prompt: 'select_account',
    });
  } else {
    provider.setCustomParameters({ prompt: 'select_account' });
  }
  return signInWithPopup(auth, provider);
}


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

export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();
