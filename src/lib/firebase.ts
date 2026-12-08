import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  Database,
  getDatabase,
  onDisconnect,
  onValue,
  push,
  ref,
  remove,
  set,
  get as rtdbGet,
  query as rtdbQuery,
  limitToLast,
} from 'firebase/database';
import {
  Firestore,
  addDoc,
  collection,
  doc,
  getDoc,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { AuthUser, FirebaseConfigInput, PeerProfile } from '../types/chaosprep';

const FB_CONFIG_KEY = 'chaosprep_firebase_config';

export function getStoredFirebaseConfig(): FirebaseConfigInput | null {
  const envApiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const envProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const envAuthDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
  const envAppId = import.meta.env.VITE_FIREBASE_APP_ID;

  if (envApiKey && envProjectId && envAuthDomain && envAppId) {
    return {
      apiKey: envApiKey,
      authDomain: envAuthDomain,
      databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || '',
      projectId: envProjectId,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
      appId: envAppId,
    };
  }

  try {
    const raw = localStorage.getItem(FB_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FirebaseConfigInput;
      if (parsed.apiKey && parsed.projectId && parsed.authDomain && parsed.appId) {
        return parsed;
      }
    }
  } catch {
    // ignore invalid stored config
  }
  return null;
}

export function saveStoredFirebaseConfig(cfg: FirebaseConfigInput | null): void {
  if (!cfg) {
    localStorage.removeItem(FB_CONFIG_KEY);
  } else {
    localStorage.setItem(FB_CONFIG_KEY, JSON.stringify(cfg));
  }
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;
let cachedRtdb: Database | null = null;

export function initFirebaseClient(): {
  configured: boolean;
  app: FirebaseApp | null;
  auth: Auth | null;
  db: Firestore | null;
  rtdb: Database | null;
} {
  const cfg = getStoredFirebaseConfig();
  if (!cfg) {
    return { configured: false, app: null, auth: null, db: null, rtdb: null };
  }
  try {
    if (!cachedApp) {
      cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(cfg);
      cachedAuth = getAuth(cachedApp);
      cachedDb = getFirestore(cachedApp);
      if (cfg.databaseURL) {
        cachedRtdb = getDatabase(cachedApp, cfg.databaseURL);
      }
    }
    return { configured: true, app: cachedApp, auth: cachedAuth, db: cachedDb, rtdb: cachedRtdb };
  } catch {
    return { configured: false, app: null, auth: null, db: null, rtdb: null };
  }
}

export function mapFirebaseUser(user: User): AuthUser {
  const isGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  return {
    uid: user.uid,
    email: user.email || '',
    displayName: user.displayName || user.email?.split('@')[0] || 'Aspirant',
    photoURL: user.photoURL || undefined,
    provider: isGoogle ? 'google' : 'gmail-password',
  };
}

export async function firebaseGoogleSignIn(): Promise<AuthUser> {
  const { auth } = initFirebaseClient();
  if (!auth) throw new Error('Firebase is not configured yet.');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return mapFirebaseUser(cred.user);
}

export async function firebaseEmailSignIn(email: string, password: string): Promise<AuthUser> {
  const { auth } = initFirebaseClient();
  if (!auth) throw new Error('Firebase is not configured yet.');
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return mapFirebaseUser(cred.user);
}

export async function firebaseEmailSignUp(
  email: string,
  password: string,
  displayName: string
): Promise<AuthUser> {
  const { auth } = initFirebaseClient();
  if (!auth) throw new Error('Firebase is not configured yet.');
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim() });
  }
  return mapFirebaseUser(cred.user);
}

export async function firebaseSignOut(): Promise<void> {
  const { auth } = initFirebaseClient();
  if (auth) await signOut(auth);
}

export function subscribeFirebaseAuth(cb: (user: AuthUser | null) => void): () => void {
  const { auth } = initFirebaseClient();
  if (!auth) return () => {};
  return onAuthStateChanged(auth, (u) => {
    cb(u ? mapFirebaseUser(u) : null);
  });
}

// Cloud Workspace Backup (uses Realtime Database if databaseURL configured, else Firestore)
export async function saveUserWorkspaceToCloud(uid: string, payload: unknown): Promise<void> {
  const { rtdb, db } = initFirebaseClient();
  if (rtdb) {
    await set(ref(rtdb, `users/${uid}/workspace`), { data: payload, updatedAt: Date.now() });
    return;
  }
  if (db) {
    await setDoc(doc(db, 'users', uid), { workspace: payload, updatedAt: Date.now() }, { merge: true });
  }
}

export async function loadUserWorkspaceFromCloud(uid: string): Promise<unknown | null> {
  const { rtdb, db } = initFirebaseClient();
  if (rtdb) {
    const snap = await rtdbGet(ref(rtdb, `users/${uid}/workspace`));
    if (snap.exists()) {
      return snap.val()?.data || null;
    }
    return null;
  }
  if (db) {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      return snap.data()?.workspace || null;
    }
  }
  return null;
}

// Strip undefined properties so RTDB/Firestore accept the object cleanly
function sanitize<T extends object>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export async function publishPeerPresenceToFirestore(uid: string, profile: PeerProfile): Promise<void> {
  const { rtdb, db } = initFirebaseClient();
  const cleanProfile = sanitize({
    ...profile,
    id: uid,
    lastSeenAt: Date.now(),
  });

  if (rtdb) {
    const pRef = ref(rtdb, `peers/${uid}`);
    await set(pRef, cleanProfile);
    onDisconnect(pRef)
      .update({ status: 'offline', statusLabel: 'Offline', isOnline: false, lastSeenAt: Date.now() })
      .catch(() => {});
    return;
  }

  if (db) {
    await setDoc(doc(db, 'peers', uid), cleanProfile, { merge: true });
  }
}

export function subscribeFirestorePeers(
  onPeers: (peers: PeerProfile[]) => void
): () => void {
  const { rtdb, db } = initFirebaseClient();
  if (rtdb) {
    return onValue(ref(rtdb, 'peers'), (snap) => {
      const val = snap.val() as Record<string, PeerProfile> | null;
      if (!val) {
        onPeers([]);
        return;
      }
      const list = Object.entries(val).map(([id, data]) => ({ ...data, id }));
      onPeers(list);
    });
  }
  if (db) {
    return onSnapshot(collection(db, 'peers'), (snap) => {
      const list: PeerProfile[] = [];
      snap.forEach((d) => {
        const data = d.data() as PeerProfile;
        list.push({ ...data, id: d.id });
      });
      onPeers(list);
    });
  }
  return () => {};
}

export interface VoiceSignalPayload {
  id?: string;
  fromId: string;
  kind: 'offer' | 'answer' | 'ice' | 'hangup';
  data: unknown;
  timestamp: number;
}

export interface CommunityChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export async function sendCommunityChatMessage(
  msg: Omit<CommunityChatMessage, 'id' | 'timestamp'>
): Promise<void> {
  const { rtdb } = initFirebaseClient();
  if (!rtdb) return;
  try {
    await push(ref(rtdb, 'communityChat'), {
      ...msg,
      timestamp: Date.now(),
    });
  } catch {
    // ignore if rules restrict path
  }
}

export function subscribeCommunityChat(
  onMessages: (msgs: CommunityChatMessage[]) => void
): () => void {
  const { rtdb } = initFirebaseClient();
  if (!rtdb) return () => {};
  try {
    const q = rtdbQuery(ref(rtdb, 'communityChat'), limitToLast(50));
    return onValue(
      q,
      (snap) => {
        const val = snap.val() as Record<string, Omit<CommunityChatMessage, 'id'>> | null;
        if (!val) {
          onMessages([]);
          return;
        }
        const list = Object.entries(val)
          .map(([id, m]) => ({ id, ...m }))
          .sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
        onMessages(list);
      },
      () => {
        onMessages([]);
      }
    );
  } catch {
    return () => {};
  }
}

export async function sendFirebaseVoiceSignal(
  targetUid: string,
  signal: Omit<VoiceSignalPayload, 'id' | 'timestamp'>
): Promise<void> {
  const { rtdb } = initFirebaseClient();
  if (!rtdb) return;
  await push(ref(rtdb, `nudges/${targetUid}/voiceSignals`), {
    ...signal,
    timestamp: Date.now(),
  });
}

export function subscribeFirebaseVoiceSignals(
  myUid: string,
  onSignal: (sig: VoiceSignalPayload) => void
): () => void {
  const { rtdb } = initFirebaseClient();
  if (!rtdb) return () => {};
  const startedAt = Date.now();
  const seen = new Set<string>();
  const q = rtdbQuery(ref(rtdb, `nudges/${myUid}/voiceSignals`), limitToLast(30));
  return onValue(q, (snap) => {
    const val = snap.val() as Record<string, VoiceSignalPayload> | null;
    if (!val) return;
    for (const [id, sig] of Object.entries(val)) {
      if (!seen.has(id) && sig.timestamp >= startedAt - 5000) {
        seen.add(id);
        onSignal({ ...sig, id });
        remove(ref(rtdb, `nudges/${myUid}/voiceSignals/${id}`)).catch(() => {});
      }
    }
  });
}

export async function sendFirestoreNudge(
  targetUid: string,
  fromName: string,
  fromCode: string,
  message: string
): Promise<void> {
  const { rtdb, db } = initFirebaseClient();
  const payload = {
    fromName,
    fromCode,
    message,
    timestamp: Date.now(),
  };
  if (rtdb) {
    await push(ref(rtdb, `nudges/${targetUid}`), payload);
    return;
  }
  if (db) {
    await addDoc(collection(db, 'peers', targetUid, 'nudges'), payload);
  }
}

export function subscribeFirestoreNudges(
  myUid: string,
  onNudge: (nudge: { id: string; fromName: string; fromCode: string; message: string; timestamp: number }) => void
): () => void {
  const { rtdb, db } = initFirebaseClient();
  const startedAt = Date.now();
  if (rtdb) {
    const q = rtdbQuery(ref(rtdb, `nudges/${myUid}`), limitToLast(5));
    const seen = new Set<string>();
    return onValue(q, (snap) => {
      const val = snap.val() as Record<string, { fromName: string; fromCode: string; message: string; timestamp: number }> | null;
      if (!val) return;
      for (const [id, d] of Object.entries(val)) {
        if (id === 'voiceSignals' || !d || typeof d.timestamp !== 'number') continue;
        if (!seen.has(id) && d.timestamp >= startedAt - 2000) {
          seen.add(id);
          onNudge({ id, ...d });
        }
      }
    });
  }
  if (db) {
    const q = query(
      collection(db, 'peers', myUid, 'nudges'),
      orderBy('timestamp', 'desc'),
      limit(5)
    );
    return onSnapshot(q, (snap) => {
      snap.docChanges().forEach((change) => {
        if (change.type === 'added') {
          const d = change.doc.data() as {
            fromName: string;
            fromCode: string;
            message: string;
            timestamp: number;
          };
          if (d.timestamp >= startedAt - 2000) {
            onNudge({ id: change.doc.id, ...d });
          }
        }
      });
    });
  }
  return () => {};
}
