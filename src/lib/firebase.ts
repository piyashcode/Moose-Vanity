import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { GmailMessagePreview } from '../types/moose';

export const ADMIN_EMAIL = 'mahfuzpiyash20@gmail.com';

// Primary Firebase App for Firestore & Storefront/Admin Authentication
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const primaryGoogleProvider = new GoogleAuthProvider();

// Secondary Firebase App for Gmail Workspace OAuth (in-memory token only)
const gmailOAuthConfig = {
  projectId: 'project-392c2b55-590a-406c-adf',
  appId: '1:1045326659385:web:9058b6f74d4091835e72e8',
  apiKey: 'AIzaSyCat9DQgxhtZVqA8bKj9_ZwC0asFOAibYM',
  authDomain: 'project-392c2b55-590a-406c-adf.firebaseapp.com',
  storageBucket: 'project-392c2b55-590a-406c-adf.firebasestorage.app',
  messagingSenderId: '1045326659385',
};

const gmailApp = initializeApp(gmailOAuthConfig, 'gmailWorkspaceOAuth');
export const gmailAuth = getAuth(gmailApp);

const gmailProvider = new GoogleAuthProvider();
gmailProvider.addScope('https://www.googleapis.com/auth/gmail.send');
gmailProvider.addScope('https://www.googleapis.com/auth/gmail.readonly');

// Strictly in-memory Gmail access token (never stored in localStorage/sessionStorage)
let cachedGmailAccessToken: string | null = null;
let cachedGmailEmail: string | null = null;
let isGmailSigningIn = false;

export const testConnection = async (): Promise<void> => {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
};

void testConnection();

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

export const signInWithGoogle = async (): Promise<User> => {
  const result = await signInWithPopup(auth, primaryGoogleProvider);
  return result.user;
};

export const signOutStore = async (): Promise<void> => {
  cachedGmailAccessToken = null;
  cachedGmailEmail = null;
  await Promise.all([signOut(auth), signOut(gmailAuth)]);
};

export const initGmailAuthListener = (
  onConnected: (email: string | null, token: string) => void,
  onDisconnected: () => void
) => {
  return onAuthStateChanged(gmailAuth, (user) => {
    if (user && cachedGmailAccessToken) {
      onConnected(cachedGmailEmail || user.email, cachedGmailAccessToken);
    } else if (!isGmailSigningIn) {
      cachedGmailAccessToken = null;
      cachedGmailEmail = null;
      onDisconnected();
    }
  });
};

export const connectGmailWorkspace = async (): Promise<{
  email: string | null;
  accessToken: string;
}> => {
  try {
    isGmailSigningIn = true;
    const result = await signInWithPopup(gmailAuth, gmailProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Gmail access token. Please allow Gmail permissions.');
    }
    cachedGmailAccessToken = credential.accessToken;
    cachedGmailEmail = result.user.email;
    return {
      email: cachedGmailEmail,
      accessToken: cachedGmailAccessToken,
    };
  } finally {
    isGmailSigningIn = false;
  }
};

export const disconnectGmailWorkspace = async (): Promise<void> => {
  cachedGmailAccessToken = null;
  cachedGmailEmail = null;
  await signOut(gmailAuth);
};

export const getGmailAccessToken = (): string | null => cachedGmailAccessToken;

function encodeBase64UrlUtf8(raw: string): string {
  const bytes = new TextEncoder().encode(raw);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sendGmailMessage(params: {
  to: string;
  subject: string;
  bodyText: string;
}): Promise<{ id: string }> {
  const token = getGmailAccessToken();
  if (!token) {
    throw new Error('Gmail is not connected yet. Connect Gmail in the Seller Studio first.');
  }

  const safeTo = params.to.replace(/[\r\n]/g, '').trim();
  const safeSubject = params.subject.replace(/[\r\n]/g, ' ').trim();

  const rfc2822 = [
    `To: ${safeTo}`,
    `Subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(safeSubject)))}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    params.bodyText,
  ].join('\r\n');

  const raw = encodeBase64UrlUtf8(rfc2822);

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gmail API error (${response.status}): ${errText}`);
  }

  return (await response.json()) as { id: string };
}

export async function fetchRecentGmailNotifications(
  maxResults = 8
): Promise<GmailMessagePreview[]> {
  const token = getGmailAccessToken();
  if (!token) {
    throw new Error('Connect Gmail to read recent notifications.');
  }

  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  if (!listRes.ok) {
    const errText = await listRes.text();
    throw new Error(`Unable to load Gmail messages (${listRes.status}): ${errText}`);
  }

  const listData = (await listRes.json()) as {
    messages?: { id: string; threadId: string }[];
  };

  if (!listData.messages || listData.messages.length === 0) {
    return [];
  }

  const details = await Promise.all(
    listData.messages.map(async (msg) => {
      const detailRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!detailRes.ok) return null;
      const detail = (await detailRes.json()) as {
        id: string;
        threadId: string;
        snippet?: string;
        payload?: { headers?: { name: string; value: string }[] };
      };
      const headers = detail.payload?.headers || [];
      const getHeader = (name: string) =>
        headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';
      return {
        id: detail.id,
        threadId: detail.threadId,
        from: getHeader('From') || 'Unknown Sender',
        subject: getHeader('Subject') || '(No Subject)',
        date: getHeader('Date') || '',
        snippet: detail.snippet || '',
      } as GmailMessagePreview;
    })
  );

  return details.filter((d): d is GmailMessagePreview => d !== null);
}
