import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AuthUser,
  ChapterProgress,
  ChapterTrackerField,
  DailyQuestionsLog,
  ErrorLogEntry,
  FirebaseConfigInput,
  KioChatSession,
  MockTestEntry,
  NavView,
  PeerProfile,
  PeerStatusKind,
  RadioStation,
  StudyTarget,
  StudyTask,
  SubjectDef,
  SyllabusChapterDef,
  TimerMode,
  TimerSession,
  UserSettings,
} from '../types/chaosprep';
import {
  DEFAULT_SUBJECTS,
  DEFAULT_TRACKER_FIELDS,
  JEE_CHAPTERS_DATA,
  RADIO_PRESETS,
} from '../data/syllabus';
import {
  computeStudyAnalytics,
  generateFriendCode,
  getLogicalDateStr,
  playAlertTone,
  uid,
} from '../utils/helpers';
import {
  firebaseEmailSignIn,
  firebaseEmailSignUp,
  firebaseGoogleSignIn,
  firebaseSignOut,
  getStoredFirebaseConfig,
  initFirebaseClient,
  loadUserWorkspaceFromCloud,
  publishPeerPresenceToFirestore,
  saveStoredFirebaseConfig,
  saveUserWorkspaceToCloud,
  sendFirestoreNudge,
  sendFirebaseVoiceSignal,
  subscribeFirebaseAuth,
  subscribeFirebaseVoiceSignals,
  subscribeFirestoreNudges,
  subscribeFirestorePeers,
  CommunityChatMessage,
  sendCommunityChatMessage,
  subscribeCommunityChat,
} from '../lib/firebase';
import { PeerVoiceEngine } from '../lib/voiceEngine';
import { captureVideoFrameAsDataUrl } from '../lib/studyProof';

const STORAGE_KEY = 'chaosprep_clone_v2_state';
const LOCAL_AUTH_KEY = 'chaosprep_local_auth_user';

export const DEFAULT_SETTINGS: UserSettings = {
  onboarded: false,
  displayName: 'Aspirant',
  email: '',
  targetExam: 'JEE Main',
  targetSession: 'April',
  targetYear: '2027',
  examDate: '2027-04-04',
  darkMode: false,
  theme: 'crimson',
  font: 'comicsans',
  showCountdown: true,
  countdownBannerUrl: '',
  backgroundUrl: '',
  backgroundOpacity: 25,
  enableMusicWidget: true,
  enableKioWidget: true,
  dayRolloverHour: 4,
  dailyQuestionTarget: 50,
  sessionQuestionTarget: 20,
  showDailyQuestionsInTimer: true,
  breakOvertimeCounter: true,
  alertSound: 'Modern Chime (Harmonic)',
  alertVolume: 80,
  pomodoroStudyMins: 25,
  pomodoroBreakMins: 5,
  kioApiKey: '',
  kioCustomInstructions: '',
  myFriendCode: generateFriendCode(),
  myBannerTheme: 'default',
  myBannerUrl: '',
  myAvatarShape: 'squircle',
  myAvatarEmoji: '🎯',
  myAvatarUrl: '',
  myCustomStatus: '',
  myCustomBadge: '',
  shareTasksWithPeers: true,
  allowPeerNotifications: false,
};

function buildInitialProgress(): Record<string, ChapterProgress> {
  const map: Record<string, ChapterProgress> = {};
  JEE_CHAPTERS_DATA.forEach((ch, idx) => {
    map[ch.id] = {
      status: 'todo',
      priority: ch.priority,
      hidden: false,
      order: idx,
      counts: { lec: 0, dpp: 0, rev: 0 },
      targets: {},
      checks: { pyq: false },
      topics: (ch.defaultTopics || []).map((t, i) => ({
        id: `${ch.id}_t_${i}`,
        title: t,
        done: false,
      })),
      resources: [],
    };
  });
  return map;
}

export interface PersistedData {
  settings: UserSettings;
  subjects: SubjectDef[];
  tasks: StudyTask[];
  targets: StudyTarget[];
  sessions: TimerSession[];
  chapters: SyllabusChapterDef[];
  chapterProgress: Record<string, ChapterProgress>;
  trackerFields: ChapterTrackerField[];
  mockTests: MockTestEntry[];
  mockCategories: string[];
  errorLogs: ErrorLogEntry[];
  dailyQuestions: Record<string, DailyQuestionsLog>;
  customStations: RadioStation[];
  kioChats: KioChatSession[];
  peerFriendCodes: string[];
  pinnedPeerIds: string[];
  samplePeersEnabled: boolean;
}

function getInitialData(): PersistedData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedData>;
      const baseProgress = buildInitialProgress();
      const migratedFlag = localStorage.getItem('chaosprep_crimson_light_v1');
      let mergedSettings = { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) };
      if (!migratedFlag) {
        mergedSettings = {
          ...mergedSettings,
          darkMode: false,
          theme: 'crimson',
          font: 'comicsans',
        };
        localStorage.setItem('chaosprep_crimson_light_v1', '1');
      }
      return {
        settings: mergedSettings,
        subjects: parsed.subjects?.length ? parsed.subjects : DEFAULT_SUBJECTS,
        tasks: parsed.tasks || [],
        targets: parsed.targets || [],
        sessions: parsed.sessions || [],
        chapters: parsed.chapters?.length ? parsed.chapters : JEE_CHAPTERS_DATA,
        chapterProgress: { ...baseProgress, ...(parsed.chapterProgress || {}) },
        trackerFields: parsed.trackerFields?.length ? parsed.trackerFields : DEFAULT_TRACKER_FIELDS,
        mockTests: parsed.mockTests || [],
        mockCategories: parsed.mockCategories?.length
          ? parsed.mockCategories
          : ['Full Syllabus', 'Part Test', 'PYP Shift', 'Coaching AITS'],
        errorLogs: parsed.errorLogs || [],
        dailyQuestions: parsed.dailyQuestions || {},
        customStations: parsed.customStations || [],
        kioChats: parsed.kioChats || [],
        peerFriendCodes: parsed.peerFriendCodes || [],
        pinnedPeerIds: parsed.pinnedPeerIds || [],
        samplePeersEnabled: parsed.samplePeersEnabled ?? false,
      };
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
    settings: DEFAULT_SETTINGS,
    subjects: DEFAULT_SUBJECTS,
    tasks: [],
    targets: [],
    sessions: [],
    chapters: JEE_CHAPTERS_DATA,
    chapterProgress: buildInitialProgress(),
    trackerFields: DEFAULT_TRACKER_FIELDS,
    mockTests: [],
    mockCategories: ['Full Syllabus', 'Part Test', 'PYP Shift', 'Coaching AITS'],
    errorLogs: [],
    dailyQuestions: {},
    customStations: [],
    kioChats: [],
    peerFriendCodes: [],
    pinnedPeerIds: [],
    samplePeersEnabled: false,
  };
}

function getInitialLocalAuth(): AuthUser | null {
  try {
    const raw = localStorage.getItem(LOCAL_AUTH_KEY);
    if (raw) return JSON.parse(raw) as AuthUser;
  } catch {
    // ignore
  }
  return null;
}

export interface LiveTimerState {
  mode: TimerMode;
  isRunning: boolean;
  isPaused: boolean;
  elapsedSeconds: number;
  customMinutes: number;
  pomodoroPhase: 'study' | 'break';
  pomodoroRound: number;
  overtimeSeconds: number;
  selectedSubjectId: string;
  linkedTaskId: string;
  sessionStartedAt: number | null;
  sessionQuestionsSolved: number;
  sessionQuestionsSaved: number;
  zenMode: boolean;
}

export interface NudgeToast {
  id: string;
  fromName: string;
  fromCode: string;
  message: string;
  timestamp: number;
}

interface ChaosContextValue {
  data: PersistedData;
  activeView: NavView;
  setActiveView: (v: NavView) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  addTaskModalOpen: boolean;
  setAddTaskModalOpen: (v: boolean) => void;
  addTaskInitialDate: string;
  openAddTaskModal: (dateStr?: string) => void;
  dailySummaryOpen: boolean;
  setDailySummaryOpen: (v: boolean) => void;
  radioOpen: boolean;
  setRadioOpen: (v: boolean) => void;
  kioOpen: boolean;
  setKioOpen: (v: boolean) => void;

  // Firebase & Auth
  authUser: AuthUser | null;
  authModalOpen: boolean;
  setAuthModalOpen: (v: boolean) => void;
  firebaseConfigured: boolean;
  firebaseConfig: FirebaseConfigInput | null;
  saveFirebaseConfig: (cfg: FirebaseConfigInput | null) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithGmailPassword: (email: string, password: string) => Promise<void>;
  signUpWithGmailPassword: (email: string, password: string, name: string) => Promise<void>;
  signInLocalGmail: (email: string, name: string) => void;
  logoutUser: () => Promise<void>;
  syncCloudNow: () => Promise<void>;

  // Settings & Data mutations
  updateSettings: (patch: Partial<UserSettings>) => void;
  resetAllData: () => void;
  importAllData: (jsonStr: string) => boolean;

  // Subjects
  addSubject: (name: string, short: string, colorKey: SubjectDef['colorKey']) => void;
  updateSubject: (id: string, patch: Partial<SubjectDef>) => void;
  deleteSubject: (id: string) => void;

  // Tasks
  addTask: (task: Omit<StudyTask, 'id' | 'createdAt'>) => void;
  toggleTask: (id: string) => void;
  updateTask: (id: string, patch: Partial<StudyTask>) => void;
  deleteTask: (id: string) => void;

  // Targets
  addTarget: (target: Omit<StudyTarget, 'id' | 'createdAt'>) => void;
  moveTarget: (id: string, column: StudyTarget['column']) => void;
  deleteTarget: (id: string) => void;

  // Timer
  timer: LiveTimerState;
  setTimerMode: (m: TimerMode) => void;
  setCustomMinutes: (mins: number) => void;
  setTimerSubject: (subjectId: string) => void;
  setLinkedTask: (taskId: string) => void;
  setZenMode: (v: boolean) => void;
  startOrResumeTimer: () => void;
  pauseTimer: () => void;
  saveStoppedSession: (note?: string) => void;
  discardStoppedSession: () => void;
  incrementSessionQuestion: (delta: number) => void;
  setSessionQuestionsSolved: (count: number) => void;
  commitSessionQuestions: () => void;
  undoSessionQuestions: () => void;
  resetDailyQuestionsForDate: (date: string) => void;
  addManualSession: (session: Omit<TimerSession, 'id'>) => void;
  deleteSession: (id: string) => void;

  // Syllabus
  updateChapterProgress: (chapterId: string, updater: (prev: ChapterProgress) => ChapterProgress) => void;
  addChapter: (ch: Omit<SyllabusChapterDef, 'id'>) => void;
  renameChapter: (chapterId: string, name: string) => void;
  resetSyllabusProgress: () => void;
  setTrackerFields: (fields: ChapterTrackerField[]) => void;

  // Stats
  addMockTest: (m: Omit<MockTestEntry, 'id' | 'createdAt'>) => void;
  deleteMockTest: (id: string) => void;
  addMockCategory: (cat: string) => void;
  addErrorLog: (e: Omit<ErrorLogEntry, 'id' | 'createdAt'>) => void;
  deleteErrorLog: (id: string) => void;
  setDailyQuestionCount: (date: string, subjectId: string, count: number) => void;
  incrementDailyQuestion: (date: string, subjectId: string, delta: number) => void;

  // Radio & Kio
  allRadioStations: RadioStation[];
  addCustomStation: (s: Omit<RadioStation, 'id'>) => void;
  deleteCustomStation: (id: string) => void;
  saveKioChats: (chats: KioChatSession[]) => void;

  // Peers (Live Firebase Firestore + WebSocket)
  wsConnected: boolean;
  peers: PeerProfile[];
  myPeerProfile: PeerProfile;
  nudgeToasts: NudgeToast[];
  dismissNudgeToast: (id: string) => void;
  addPeerByCode: (code: string) => void;
  removePeer: (peerId: string) => void;
  togglePinPeer: (peerId: string) => void;
  sendNudgeToPeer: (peerId: string, message?: string) => boolean;
  toggleSamplePeers: () => void;

  // Live Walkie-Talkie / Open Mic
  micActive: boolean;
  micTargetPeerId: string | null;
  speakingPeerIds: string[];
  audioBlocked: boolean;
  voiceError: string | null;
  toggleMic: (targetPeerId?: string | null) => Promise<void>;
  startPushToTalk: (targetPeerId?: string | null) => Promise<void>;
  stopMic: () => void;
  unlockVoiceAudio: () => void;
  screenProofEnabled: boolean;
  cameraProofEnabled: boolean;
  toggleScreenProof: () => Promise<void>;
  toggleCameraProof: () => Promise<void>;
  chatMessages: CommunityChatMessage[];
  chatToasts: CommunityChatMessage[];
  sendChatMessage: (text: string) => Promise<void>;
  dismissChatToast: (id: string) => void;

  logicalToday: string;
  analytics: ReturnType<typeof computeStudyAnalytics>;
}

const ChaosContext = createContext<ChaosContextValue | null>(null);

const SAMPLE_PEERS: PeerProfile[] = [
  {
    id: 'sample_arjun',
    friendCode: 'CP-ARJ92X',
    name: 'Arjun Verma',
    email: 'arjun.verma@gmail.com',
    targetExam: 'JEE Adv 2027',
    status: 'pomodoro',
    statusLabel: 'Pomodoro: Physics',
    subjectId: 'sub_physics',
    currentTaskTitle: 'Rotational Motion PYQs (25 Qs)',
    sessionStartedAt: Date.now() - 18 * 60 * 1000,
    elapsedBaseSeconds: 0,
    todayStudySeconds: 3 * 3600 + 42 * 60,
    streakDays: 14,
    bannerTheme: 'sky',
    avatarShape: 'circle',
    avatarEmoji: '⚡',
    shareTasks: true,
    tasks: [
      { id: 'st1', title: 'Rotational Motion PYQs', subjectId: 'sub_physics', completed: false },
      { id: 'st2', title: 'GOC Resonance Sheet', subjectId: 'sub_chemistry', completed: true },
      { id: 'st3', title: 'Definite Integration 30 Qs', subjectId: 'sub_maths', completed: true },
    ],
    lastSeenAt: Date.now(),
    isOnline: true,
  },
  {
    id: 'sample_meera',
    friendCode: 'CP-MEE41K',
    name: 'Meera Nair',
    email: 'meera.nair@gmail.com',
    targetExam: 'JEE Main 2027',
    status: 'flow',
    statusLabel: 'Flow: Organic Chem',
    subjectId: 'sub_chemistry',
    currentTaskTitle: 'Aldehydes & Ketones Mechanisms',
    sessionStartedAt: Date.now() - 47 * 60 * 1000,
    elapsedBaseSeconds: 0,
    todayStudySeconds: 4 * 3600 + 15 * 60,
    streakDays: 21,
    bannerTheme: 'lavender',
    avatarShape: 'squircle',
    avatarEmoji: '🧪',
    shareTasks: true,
    tasks: [
      { id: 'mt1', title: 'Aldol & Cannizzaro Revision', subjectId: 'sub_chemistry', completed: false },
      { id: 'mt2', title: 'Electrostatics NCERT + Notes', subjectId: 'sub_physics', completed: true },
    ],
    lastSeenAt: Date.now(),
    isOnline: true,
  },
];

export const ChaosProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<PersistedData>(getInitialData);
  const [activeView, setActiveView] = useState<NavView>('planner');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [addTaskModalOpen, setAddTaskModalOpen] = useState(false);
  const [addTaskInitialDate, setAddTaskInitialDate] = useState(() =>
    getLogicalDateStr(getInitialData().settings.dayRolloverHour)
  );
  const [dailySummaryOpen, setDailySummaryOpen] = useState(false);
  const [radioOpen, setRadioOpen] = useState(false);
  const [kioOpen, setKioOpen] = useState(false);

  const [authUser, setAuthUser] = useState<AuthUser | null>(getInitialLocalAuth);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseConfigInput | null>(
    getStoredFirebaseConfig
  );
  const firebaseConfigured = Boolean(firebaseConfig);

  const [timer, setTimer] = useState<LiveTimerState>({
    mode: 'flow',
    isRunning: false,
    isPaused: false,
    elapsedSeconds: 0,
    customMinutes: 60,
    pomodoroPhase: 'study',
    pomodoroRound: 1,
    overtimeSeconds: 0,
    selectedSubjectId: 'sub_physics',
    linkedTaskId: '',
    sessionStartedAt: null,
    sessionQuestionsSolved: 0,
    sessionQuestionsSaved: 0,
    zenMode: false,
  });

  const [wsConnected, setWsConnected] = useState(false);
  const [wsPeers, setWsPeers] = useState<PeerProfile[]>([]);
  const [firestorePeers, setFirestorePeers] = useState<PeerProfile[]>([]);
  const [nudgeToasts, setNudgeToasts] = useState<NudgeToast[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const nudgeCooldownRef = useRef<Record<string, number>>({});

  // Live Voice / Open Mic state
  const [micActive, setMicActive] = useState(false);
  const [micTargetPeerId, setMicTargetPeerId] = useState<string | null>(null);
  const [speakingPeerIds, setSpeakingPeerIds] = useState<string[]>([]);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const voiceEngineRef = useRef<PeerVoiceEngine | null>(null);

  // Sync HTML attributes for dark mode, theme, and font
  useEffect(() => {
    const html = document.documentElement;
    if (data.settings.darkMode) {
      html.classList.add('dark');
      html.classList.remove('light');
    } else {
      html.classList.remove('dark');
      html.classList.add('light');
    }
    if (data.settings.theme === 'default') {
      html.removeAttribute('data-theme');
    } else {
      html.setAttribute('data-theme', data.settings.theme);
    }
    html.setAttribute('data-font', data.settings.font);
  }, [data.settings.darkMode, data.settings.theme, data.settings.font]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }
  }, [data]);

  // Subscribe to Firebase Auth when configured
  useEffect(() => {
    if (!firebaseConfigured) return;
    const unsub = subscribeFirebaseAuth(async (u) => {
      if (u) {
        setAuthUser(u);
        setData((d) => ({
          ...d,
          settings: {
            ...d.settings,
            displayName: u.displayName || d.settings.displayName,
            email: u.email || d.settings.email,
          },
        }));
        try {
          const cloudData = (await loadUserWorkspaceFromCloud(u.uid)) as Partial<PersistedData> | null;
          if (cloudData && cloudData.settings) {
            setData((cur) => ({
              ...cur,
              ...cloudData,
              settings: { ...cur.settings, ...cloudData.settings, onboarded: true },
            }));
          }
        } catch {
          // ignore initial cloud load failure
        }
      }
    });
    return () => unsub();
  }, [firebaseConfigured]);

  // Subscribe to Firestore/RTDB peers, nudges, and voice signals when signed into Firebase
  useEffect(() => {
    if (!firebaseConfigured || !authUser || authUser.provider === 'local-gmail') return;
    const unsubPeers = subscribeFirestorePeers((list) => {
      setFirestorePeers(list);
    });
    const unsubNudges = subscribeFirestoreNudges(authUser.uid, (n) => {
      playAlertTone('Nudge', data.settings.alertVolume);
      setNudgeToasts((prev) => [n, ...prev].slice(0, 4));
    });
    const unsubVoice = subscribeFirebaseVoiceSignals(authUser.uid, (sig) => {
      voiceEngineRef.current?.handleIncomingSignal(sig).catch(() => {});
    });
    return () => {
      unsubPeers();
      unsubNudges();
      unsubVoice();
    };
  }, [firebaseConfigured, authUser?.uid, authUser?.provider, data.settings.alertVolume]);

  // Auto-save workspace to Firebase Realtime Database whenever data changes
  useEffect(() => {
    if (!firebaseConfigured || !authUser || authUser.provider === 'local-gmail') return;
    const id = window.setTimeout(() => {
      saveUserWorkspaceToCloud(authUser.uid, data).catch(() => {});
    }, 1500);
    return () => window.clearTimeout(id);
  }, [data, firebaseConfigured, authUser?.uid, authUser?.provider]);

  const logicalToday = useMemo(
    () => getLogicalDateStr(data.settings.dayRolloverHour),
    [data.settings.dayRolloverHour]
  );

  const analytics = useMemo(
    () => computeStudyAnalytics(data.sessions, logicalToday),
    [data.sessions, logicalToday]
  );

  // Global timer tick
  useEffect(() => {
    if (!timer.isRunning || timer.isPaused) return;
    const id = window.setInterval(() => {
      setTimer((prev) => {
        if (!prev.isRunning || prev.isPaused) return prev;
        const nextElapsed = prev.elapsedSeconds + 1;

        if (prev.mode === 'pomodoro') {
          const phaseLimit =
            prev.pomodoroPhase === 'study'
              ? data.settings.pomodoroStudyMins * 60
              : data.settings.pomodoroBreakMins * 60;

          if (prev.pomodoroPhase === 'study' && nextElapsed === phaseLimit) {
            playAlertTone(data.settings.alertSound, data.settings.alertVolume);
            const now = Date.now();
            const linkedTask = data.tasks.find((t) => t.id === prev.linkedTaskId);
            const session: TimerSession = {
              id: uid('sess'),
              date: logicalToday,
              startTime: prev.sessionStartedAt || now - phaseLimit * 1000,
              endTime: now,
              durationSeconds: phaseLimit,
              subjectId: prev.selectedSubjectId,
              mode: 'pomodoro',
              linkedTaskId: linkedTask?.id,
              linkedTaskTitle: linkedTask?.title,
              questionsSolved: prev.sessionQuestionsSolved,
            };
            setData((d) => ({ ...d, sessions: [session, ...d.sessions] }));
            return {
              ...prev,
              pomodoroPhase: 'break',
              elapsedSeconds: 0,
              overtimeSeconds: 0,
              sessionStartedAt: now,
            };
          }

          if (prev.pomodoroPhase === 'break' && nextElapsed >= phaseLimit) {
            if (nextElapsed === phaseLimit) {
              playAlertTone(data.settings.alertSound, data.settings.alertVolume);
            }
            if (data.settings.breakOvertimeCounter) {
              return {
                ...prev,
                elapsedSeconds: phaseLimit,
                overtimeSeconds: prev.overtimeSeconds + 1,
              };
            }
            return {
              ...prev,
              pomodoroPhase: 'study',
              pomodoroRound: prev.pomodoroRound + 1,
              elapsedSeconds: 0,
              overtimeSeconds: 0,
              sessionStartedAt: Date.now(),
            };
          }
        }

        if (prev.mode === 'custom') {
          const targetSec = prev.customMinutes * 60;
          if (nextElapsed === targetSec) {
            playAlertTone(data.settings.alertSound, data.settings.alertVolume);
          }
        }

        return { ...prev, elapsedSeconds: nextElapsed };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    timer.isRunning,
    timer.isPaused,
    data.settings.pomodoroStudyMins,
    data.settings.pomodoroBreakMins,
    data.settings.alertSound,
    data.settings.alertVolume,
    data.settings.breakOvertimeCounter,
    data.tasks,
    logicalToday,
  ]);

  const [screenProofEnabled, setScreenProofEnabled] = useState(false);
  const [cameraProofEnabled, setCameraProofEnabled] = useState(false);
  const [screenSnapUrl, setScreenSnapUrl] = useState<string | undefined>(undefined);
  const [cameraSnapUrl, setCameraSnapUrl] = useState<string | undefined>(undefined);
  const [snapUpdatedAt, setSnapUpdatedAt] = useState<number | undefined>(undefined);

  // Build self peer profile for live broadcasting
  const myPeerProfile: PeerProfile = useMemo(() => {
    let status: PeerStatusKind = 'idle';
    let statusLabel = 'Idle';
    const subj = data.subjects.find((s) => s.id === timer.selectedSubjectId);
    const subjName = subj?.name || 'Study';

    if (timer.isRunning && !timer.isPaused) {
      if (timer.mode === 'pomodoro') {
        if (timer.pomodoroPhase === 'break') {
          status = 'break';
          statusLabel = `Break: ${data.settings.pomodoroBreakMins}m`;
        } else {
          status = 'pomodoro';
          statusLabel = `Pomodoro: ${subjName}`;
        }
      } else if (timer.selectedSubjectId === 'MockTest') {
        status = 'mock';
        statusLabel = 'Mock Test';
      } else {
        status = 'flow';
        statusLabel = `Flow: ${subjName}`;
      }
    }

    const linkedTask = data.tasks.find((t) => t.id === timer.linkedTaskId);
    const todayTasks = data.tasks.filter((t) => t.date === logicalToday);

    return {
      id: authUser?.uid || data.settings.myFriendCode,
      friendCode: data.settings.myFriendCode,
      name: authUser?.displayName || data.settings.displayName || 'Aspirant',
      email: authUser?.email || data.settings.email || undefined,
      photoURL: authUser?.photoURL,
      avatarUrl: data.settings.myAvatarUrl || authUser?.photoURL || undefined,
      customStatus: data.settings.myCustomStatus || undefined,
      customBadge: data.settings.myCustomBadge || undefined,
      targetExam: `${data.settings.targetExam} ${data.settings.targetYear}`,
      status,
      statusLabel,
      subjectId: timer.selectedSubjectId,
      currentTaskTitle: linkedTask?.title || (timer.isRunning ? subjName : undefined),
      sessionStartedAt:
        timer.isRunning && !timer.isPaused ? timer.sessionStartedAt || Date.now() : undefined,
      elapsedBaseSeconds: timer.elapsedSeconds,
      todayStudySeconds: analytics.todaySec,
      streakDays: analytics.streak,
      bannerTheme: data.settings.myBannerTheme,
      bannerUrl: data.settings.myBannerUrl,
      avatarShape: data.settings.myAvatarShape,
      avatarEmoji: data.settings.myAvatarEmoji,
      shareTasks: data.settings.shareTasksWithPeers,
      tasks: data.settings.shareTasksWithPeers
        ? todayTasks.slice(0, 8).map((t) => ({
            id: t.id,
            title: t.title,
            subjectId: t.subjectId,
            completed: t.completed,
          }))
        : [],
      lastSeenAt: Date.now(),
      isOnline: true,
      micActive,
      screenSnapUrl,
      cameraSnapUrl,
      snapUpdatedAt,
    };
  }, [
    authUser,
    data.settings,
    data.subjects,
    data.tasks,
    timer,
    logicalToday,
    analytics.todaySec,
    analytics.streak,
    micActive,
  ]);

  const myPeerRef = useRef(myPeerProfile);
  myPeerRef.current = myPeerProfile;

  // WebSocket live connection (always connects for instant LAN/local/multiplayer sync)
  useEffect(() => {
    let closed = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      if (closed) return;
      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const url = `${proto}://${window.location.host}/ws`;
      try {
        const ws = new WebSocket(url);
        wsRef.current = ws;

        ws.onopen = () => {
          setWsConnected(true);
          ws.send(
            JSON.stringify({
              type: 'presence',
              profile: myPeerRef.current,
              friendCodes: data.peerFriendCodes,
            })
          );
        };

        ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            if (msg.type === 'peers_state') {
              setWsPeers(msg.peers || []);
            } else if (msg.type === 'voice_signal' && msg.signal) {
              voiceEngineRef.current?.handleIncomingSignal(msg.signal).catch(() => {});
            } else if (msg.type === 'nudge') {
              playAlertTone('Nudge', data.settings.alertVolume);
              const toast: NudgeToast = {
                id: uid('nudge'),
                fromName: msg.fromName || 'A Peer',
                fromCode: msg.fromCode || '',
                message: msg.message || 'Nudged you to start studying!',
                timestamp: Date.now(),
              };
              setNudgeToasts((prev) => [toast, ...prev].slice(0, 4));
              if (
                data.settings.allowPeerNotifications &&
                typeof Notification !== 'undefined' &&
                Notification.permission === 'granted'
              ) {
                new Notification(`ChaosPrep Nudge from ${toast.fromName}`, {
                  body: toast.message,
                });
              }
            }
          } catch {
            // ignore bad JSON
          }
        };

        ws.onclose = () => {
          setWsConnected(false);
          if (!closed) {
            reconnectTimer = window.setTimeout(connect, 4000);
          }
        };

        ws.onerror = () => {
          ws.close();
        };
      } catch {
        setWsConnected(false);
      }
    };

    connect();
    return () => {
      closed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, []);

  // Broadcast presence to both WebSocket and Firebase whenever profile/timer/tasks change + 45s heartbeat
  const tasksSig = useMemo(() => JSON.stringify(myPeerProfile.tasks), [myPeerProfile.tasks]);
  useEffect(() => {
    const pushPresence = () => {
      const latest = { ...myPeerRef.current, lastSeenAt: Date.now() };
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'presence',
            profile: latest,
            friendCodes: data.peerFriendCodes,
          })
        );
      }
      if (firebaseConfigured && authUser && authUser.provider !== 'local-gmail') {
        publishPeerPresenceToFirestore(authUser.uid, latest).catch(() => {});
      }
    };
    pushPresence();
    const hb = window.setInterval(pushPresence, 45_000);
    return () => window.clearInterval(hb);
  }, [
    myPeerProfile.status,
    myPeerProfile.name,
    myPeerProfile.email,
    myPeerProfile.avatarUrl,
    myPeerProfile.bannerUrl,
    myPeerProfile.customStatus,
    myPeerProfile.customBadge,
    myPeerProfile.currentTaskTitle,
    myPeerProfile.sessionStartedAt,
    myPeerProfile.todayStudySeconds,
    myPeerProfile.shareTasks,
    tasksSig,
    myPeerProfile.bannerTheme,
    myPeerProfile.avatarShape,
    myPeerProfile.micActive,
    data.peerFriendCodes,
    firebaseConfigured,
    authUser?.uid,
  ]);

  // Initialize PeerVoiceEngine + unlock audio on first user interaction
  useEffect(() => {
    const engine = new PeerVoiceEngine(
      (targetId, signal) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              type: 'voice_signal',
              targetId,
              fromId: myPeerRef.current.id,
              signal: { ...signal, timestamp: Date.now() },
            })
          );
        }
        if (firebaseConfigured && authUser && authUser.provider !== 'local-gmail') {
          sendFirebaseVoiceSignal(targetId, signal).catch(() => {});
        }
      },
      (ids) => setSpeakingPeerIds(ids),
      (blocked) => setAudioBlocked(blocked)
    );
    voiceEngineRef.current = engine;

    const unlockOnce = () => {
      engine.unlockAudio();
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      engine.destroy();
    };
  }, [firebaseConfigured, authUser?.uid, authUser?.provider]);

  useEffect(() => {
    voiceEngineRef.current?.setIdentity(myPeerProfile.id);
  }, [myPeerProfile.id]);

  // Combined peer list: whoever joins the site (WebSocket or Firestore) appears in Peers!
  const peers: PeerProfile[] = useMemo(() => {
    const byId = new Map<string, PeerProfile>();
    if (data.samplePeersEnabled) {
      for (const sp of SAMPLE_PEERS) {
        byId.set(sp.id, { ...sp, pinned: data.pinnedPeerIds.includes(sp.id) });
      }
    }
    for (const fp of firestorePeers) {
      if (fp.id !== myPeerProfile.id) {
        const isStale = Date.now() - fp.lastSeenAt > 120_000;
        byId.set(fp.id, {
          ...fp,
          status: isStale ? 'offline' : fp.status,
          isOnline: !isStale,
          pinned: data.pinnedPeerIds.includes(fp.id),
        });
      }
    }
    for (const lp of wsPeers) {
      if (lp.id !== myPeerProfile.id) {
        byId.set(lp.id, { ...lp, pinned: data.pinnedPeerIds.includes(lp.id) });
      }
    }
    for (const code of data.peerFriendCodes) {
      const normalized = code.trim().toUpperCase();
      if (!normalized || normalized === myPeerProfile.friendCode) continue;
      const found = Array.from(byId.values()).find((p) => p.friendCode === normalized);
      if (!found) {
        byId.set(normalized, {
          id: normalized,
          friendCode: normalized,
          name: `Peer (${normalized})`,
          targetExam: 'JEE 2027',
          status: 'offline',
          statusLabel: 'Offline · Waiting',
          todayStudySeconds: 0,
          streakDays: 0,
          bannerTheme: 'default',
          avatarShape: 'circle',
          avatarEmoji: '👤',
          shareTasks: false,
          tasks: [],
          lastSeenAt: Date.now(),
          pinned: data.pinnedPeerIds.includes(normalized),
          isOnline: false,
        });
      }
    }
    return Array.from(byId.values());
  }, [
    wsPeers,
    firestorePeers,
    data.samplePeersEnabled,
    data.pinnedPeerIds,
    data.peerFriendCodes,
    myPeerProfile.id,
    myPeerProfile.friendCode,
  ]);

  // Auth & Firebase Actions
  const saveFirebaseConfig = (cfg: FirebaseConfigInput | null) => {
    saveStoredFirebaseConfig(cfg);
    setFirebaseConfig(cfg);
    if (cfg) initFirebaseClient();
  };

  const signInWithGoogle = async () => {
    const u = await firebaseGoogleSignIn();
    setAuthUser(u);
    setData((d) => ({
      ...d,
      settings: {
        ...d.settings,
        displayName: u.displayName,
        email: u.email,
        onboarded: true,
      },
    }));
    setAuthModalOpen(false);
  };

  const signInWithGmailPassword = async (email: string, password: string) => {
    const u = await firebaseEmailSignIn(email, password);
    setAuthUser(u);
    setData((d) => ({
      ...d,
      settings: {
        ...d.settings,
        displayName: u.displayName,
        email: u.email,
        onboarded: true,
      },
    }));
    setAuthModalOpen(false);
  };

  const signUpWithGmailPassword = async (email: string, password: string, name: string) => {
    const u = await firebaseEmailSignUp(email, password, name);
    setAuthUser(u);
    setData((d) => ({
      ...d,
      settings: {
        ...d.settings,
        displayName: name.trim() || u.displayName,
        email: u.email,
        onboarded: true,
      },
    }));
    setAuthModalOpen(false);
  };

  const signInLocalGmail = (email: string, name: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim() || cleanEmail.split('@')[0] || 'Aspirant';
    const localUser: AuthUser = {
      uid: `local_${cleanEmail.replace(/[^a-z0-9]/g, '_')}`,
      email: cleanEmail,
      displayName: cleanName,
      provider: 'local-gmail',
    };
    localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(localUser));
    setAuthUser(localUser);
    setData((d) => ({
      ...d,
      settings: {
        ...d.settings,
        displayName: cleanName,
        email: cleanEmail,
        onboarded: true,
      },
    }));
    setAuthModalOpen(false);
  };

  const logoutUser = async () => {
    localStorage.removeItem(LOCAL_AUTH_KEY);
    if (firebaseConfigured) {
      await firebaseSignOut();
    }
    setAuthUser(null);
  };

  const syncCloudNow = async () => {
    if (!firebaseConfigured || !authUser || authUser.provider === 'local-gmail') return;
    await saveUserWorkspaceToCloud(authUser.uid, data);
    await publishPeerPresenceToFirestore(authUser.uid, myPeerProfile);
  };

  // Actions
  const updateSettings = (patch: Partial<UserSettings>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  };

  const resetAllData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setData({
      ...getInitialData(),
      settings: { ...DEFAULT_SETTINGS, onboarded: true },
    });
  };

  const importAllData = (jsonStr: string) => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed && typeof parsed === 'object') {
        setData((d) => ({ ...d, ...parsed }));
        return true;
      }
    } catch {
      // invalid JSON
    }
    return false;
  };

  const addSubject = (name: string, short: string, colorKey: SubjectDef['colorKey']) => {
    setData((d) => ({
      ...d,
      subjects: [...d.subjects, { id: uid('sub'), name, short: short.toUpperCase(), colorKey }],
    }));
  };

  const updateSubject = (id: string, patch: Partial<SubjectDef>) => {
    setData((d) => ({
      ...d,
      subjects: d.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const deleteSubject = (id: string) => {
    setData((d) => ({
      ...d,
      subjects: d.subjects.filter((s) => s.id !== id || s.isDefault),
    }));
  };

  const addTask = (task: Omit<StudyTask, 'id' | 'createdAt'>) => {
    const newTask: StudyTask = { ...task, id: uid('task'), createdAt: Date.now() };
    setData((d) => ({ ...d, tasks: [newTask, ...d.tasks] }));
  };

  const toggleTask = (id: string) => {
    setData((d) => ({
      ...d,
      tasks: d.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    }));
  };

  const updateTask = (id: string, patch: Partial<StudyTask>) => {
    setData((d) => ({
      ...d,
      tasks: d.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const deleteTask = (id: string) => {
    setData((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) }));
  };

  const addTarget = (target: Omit<StudyTarget, 'id' | 'createdAt'>) => {
    setData((d) => ({
      ...d,
      targets: [{ ...target, id: uid('tgt'), createdAt: Date.now() }, ...d.targets],
    }));
  };

  const moveTarget = (id: string, column: StudyTarget['column']) => {
    setData((d) => ({
      ...d,
      targets: d.targets.map((t) => (t.id === id ? { ...t, column } : t)),
    }));
  };

  const deleteTarget = (id: string) => {
    setData((d) => ({ ...d, targets: d.targets.filter((t) => t.id !== id) }));
  };

  // Timer actions
  const setTimerMode = (mode: TimerMode) => {
    if (timer.isRunning) return;
    setTimer((t) => ({
      ...t,
      mode,
      elapsedSeconds: 0,
      overtimeSeconds: 0,
      pomodoroPhase: 'study',
      pomodoroRound: 1,
    }));
  };

  const setCustomMinutes = (mins: number) => {
    setTimer((t) => ({ ...t, customMinutes: Math.max(1, mins) }));
  };

  const setTimerSubject = (selectedSubjectId: string) => {
    setTimer((t) => ({ ...t, selectedSubjectId }));
  };

  const setLinkedTask = (linkedTaskId: string) => {
    setTimer((t) => ({ ...t, linkedTaskId }));
  };

  const setZenMode = (zenMode: boolean) => {
    setTimer((t) => ({ ...t, zenMode }));
  };

  const startOrResumeTimer = () => {
    setTimer((t) => ({
      ...t,
      isRunning: true,
      isPaused: false,
      sessionStartedAt: Date.now() - t.elapsedSeconds * 1000,
    }));
  };

  const pauseTimer = () => {
    setTimer((t) => ({ ...t, isPaused: true }));
  };

  const saveStoppedSession = (note?: string) => {
    const now = Date.now();
    const linkedTask = data.tasks.find((t) => t.id === timer.linkedTaskId);
    const sess: TimerSession = {
      id: uid('sess'),
      date: logicalToday,
      startTime: timer.sessionStartedAt || now - timer.elapsedSeconds * 1000,
      endTime: now,
      durationSeconds: Math.max(1, timer.elapsedSeconds),
      subjectId: timer.selectedSubjectId,
      mode: timer.mode,
      linkedTaskId: linkedTask?.id,
      linkedTaskTitle: linkedTask?.title,
      questionsSolved: timer.sessionQuestionsSaved,
      note: note?.trim() || undefined,
    };
    setData((d) => ({ ...d, sessions: [sess, ...d.sessions] }));
    setTimer((t) => ({
      ...t,
      isRunning: false,
      isPaused: false,
      elapsedSeconds: 0,
      overtimeSeconds: 0,
      pomodoroPhase: 'study',
      sessionStartedAt: null,
      sessionQuestionsSolved: 0,
      sessionQuestionsSaved: 0,
    }));
  };

  const discardStoppedSession = () => {
    setTimer((t) => ({
      ...t,
      isRunning: false,
      isPaused: false,
      elapsedSeconds: 0,
      overtimeSeconds: 0,
      pomodoroPhase: 'study',
      sessionStartedAt: null,
      sessionQuestionsSolved: 0,
      sessionQuestionsSaved: 0,
    }));
  };

  const timerRef = useRef(timer);
  timerRef.current = timer;

  const getDailyTotal = (dateStr: string, dState = data) =>
    Object.values(dState.dailyQuestions[dateStr]?.counts || {}).reduce((a, b) => a + b, 0);

  const incrementSessionQuestion = (delta: number) => {
    const cur = timerRef.current;
    const sessionGoal = Math.max(1, data.settings.sessionQuestionTarget || 20);
    const dailyTarget = Math.max(1, data.settings.dailyQuestionTarget || 50);
    const todayTotal = getDailyTotal(logicalToday);
    const remainingDailyCap = Math.max(0, dailyTarget - todayTotal);
    const maxAllowed = Math.min(sessionGoal, cur.sessionQuestionsSaved + remainingDailyCap);

    const next = Math.max(0, Math.min(maxAllowed, cur.sessionQuestionsSolved + delta));
    setTimer((t) => ({ ...t, sessionQuestionsSolved: next }));
  };

  const setSessionQuestionsSolved = (count: number) => {
    const cur = timerRef.current;
    const sessionGoal = Math.max(1, data.settings.sessionQuestionTarget || 20);
    const dailyTarget = Math.max(1, data.settings.dailyQuestionTarget || 50);
    const todayTotal = getDailyTotal(logicalToday);
    const remainingDailyCap = Math.max(0, dailyTarget - todayTotal);
    const maxAllowed = Math.min(sessionGoal, cur.sessionQuestionsSaved + remainingDailyCap);

    const clean = Math.max(0, Math.min(maxAllowed, count));
    setTimer((t) => ({ ...t, sessionQuestionsSolved: clean }));
  };

  const commitSessionQuestions = () => {
    const cur = timerRef.current;
    const delta = cur.sessionQuestionsSolved - cur.sessionQuestionsSaved;
    if (delta === 0) return;
    // Update ref synchronously so double-clicks cannot double-add
    timerRef.current = { ...cur, sessionQuestionsSaved: cur.sessionQuestionsSolved };
    setTimer((t) => ({ ...t, sessionQuestionsSaved: cur.sessionQuestionsSolved }));
    incrementDailyQuestion(logicalToday, cur.selectedSubjectId, delta);
  };

  const undoSessionQuestions = () => {
    const cur = timerRef.current;
    if (cur.sessionQuestionsSaved === 0 && cur.sessionQuestionsSolved === 0) return;
    const revertDelta = -cur.sessionQuestionsSaved;
    timerRef.current = { ...cur, sessionQuestionsSolved: 0, sessionQuestionsSaved: 0 };
    setTimer((t) => ({ ...t, sessionQuestionsSolved: 0, sessionQuestionsSaved: 0 }));
    if (revertDelta !== 0) {
      incrementDailyQuestion(logicalToday, cur.selectedSubjectId, revertDelta);
    }
  };

  const addManualSession = (session: Omit<TimerSession, 'id'>) => {
    setData((d) => ({
      ...d,
      sessions: [{ ...session, id: uid('sess') }, ...d.sessions],
    }));
  };

  const deleteSession = (id: string) => {
    setData((d) => ({ ...d, sessions: d.sessions.filter((s) => s.id !== id) }));
  };

  // Syllabus actions
  const updateChapterProgress = (
    chapterId: string,
    updater: (prev: ChapterProgress) => ChapterProgress
  ) => {
    setData((d) => {
      const prev = d.chapterProgress[chapterId] || {
        status: 'todo',
        priority: 'B',
        counts: { lec: 0, dpp: 0, rev: 0 },
        targets: {},
        checks: { pyq: false },
        topics: [],
        resources: [],
      };
      return {
        ...d,
        chapterProgress: { ...d.chapterProgress, [chapterId]: updater(prev) },
      };
    });
  };

  const addChapter = (ch: Omit<SyllabusChapterDef, 'id'>) => {
    const id = uid('CH');
    setData((d) => ({
      ...d,
      chapters: [...d.chapters, { ...ch, id, isCustom: true }],
      chapterProgress: {
        ...d.chapterProgress,
        [id]: {
          status: 'todo',
          priority: ch.priority,
          counts: { lec: 0, dpp: 0, rev: 0 },
          targets: {},
          checks: { pyq: false },
          topics: [],
          resources: [],
        },
      },
    }));
  };

  const renameChapter = (chapterId: string, name: string) => {
    setData((d) => ({
      ...d,
      chapters: d.chapters.map((c) => (c.id === chapterId ? { ...c, name } : c)),
    }));
  };

  const resetSyllabusProgress = () => {
    setData((d) => ({
      ...d,
      chapters: JEE_CHAPTERS_DATA,
      chapterProgress: buildInitialProgress(),
    }));
  };

  const setTrackerFields = (trackerFields: ChapterTrackerField[]) => {
    setData((d) => ({ ...d, trackerFields }));
  };

  // Stats actions
  const addMockTest = (m: Omit<MockTestEntry, 'id' | 'createdAt'>) => {
    setData((d) => ({
      ...d,
      mockTests: [{ ...m, id: uid('mock'), createdAt: Date.now() }, ...d.mockTests],
    }));
  };

  const deleteMockTest = (id: string) => {
    setData((d) => ({ ...d, mockTests: d.mockTests.filter((m) => m.id !== id) }));
  };

  const addMockCategory = (cat: string) => {
    const trimmed = cat.trim();
    if (!trimmed) return;
    setData((d) => ({
      ...d,
      mockCategories: d.mockCategories.includes(trimmed)
        ? d.mockCategories
        : [...d.mockCategories, trimmed],
    }));
  };

  const addErrorLog = (e: Omit<ErrorLogEntry, 'id' | 'createdAt'>) => {
    setData((d) => ({
      ...d,
      errorLogs: [{ ...e, id: uid('err'), createdAt: Date.now() }, ...d.errorLogs],
    }));
  };

  const deleteErrorLog = (id: string) => {
    setData((d) => ({ ...d, errorLogs: d.errorLogs.filter((e) => e.id !== id) }));
  };

  const setDailyQuestionCount = (date: string, subjectId: string, count: number) => {
    setData((d) => {
      const existing = d.dailyQuestions[date] || { date, counts: {} };
      const otherTotal = Object.entries(existing.counts)
        .filter(([k]) => k !== subjectId)
        .reduce((sum, [, v]) => sum + v, 0);
      const dailyTarget = Math.max(1, d.settings.dailyQuestionTarget || 50);
      const maxForSubj = Math.max(0, dailyTarget - otherTotal);
      const clamped = Math.max(0, Math.min(maxForSubj, count));
      return {
        ...d,
        dailyQuestions: {
          ...d.dailyQuestions,
          [date]: {
            date,
            counts: { ...existing.counts, [subjectId]: clamped },
          },
        },
      };
    });
  };

  const incrementDailyQuestion = (date: string, subjectId: string, delta: number) => {
    setData((d) => {
      const existing = d.dailyQuestions[date] || { date, counts: {} };
      const cur = existing.counts[subjectId] || 0;
      const otherTotal = Object.entries(existing.counts)
        .filter(([k]) => k !== subjectId)
        .reduce((sum, [, v]) => sum + v, 0);
      const dailyTarget = Math.max(1, d.settings.dailyQuestionTarget || 50);
      const maxForSubj = Math.max(0, dailyTarget - otherTotal);
      const next = Math.max(0, Math.min(maxForSubj, cur + delta));
      return {
        ...d,
        dailyQuestions: {
          ...d.dailyQuestions,
          [date]: {
            date,
            counts: { ...existing.counts, [subjectId]: next },
          },
        },
      };
    });
  };

  const resetDailyQuestionsForDate = (date: string) => {
    setData((d) => ({
      ...d,
      dailyQuestions: {
        ...d.dailyQuestions,
        [date]: { date, counts: {} },
      },
    }));
    setTimer((t) => ({ ...t, sessionQuestionsSolved: 0, sessionQuestionsSaved: 0 }));
  };

  // Radio & Kio
  const allRadioStations = useMemo(
    () => [...RADIO_PRESETS, ...data.customStations],
    [data.customStations]
  );

  const addCustomStation = (s: Omit<RadioStation, 'id'>) => {
    setData((d) => ({
      ...d,
      customStations: [...d.customStations, { ...s, id: uid('rad') }],
    }));
  };

  const deleteCustomStation = (id: string) => {
    setData((d) => ({
      ...d,
      customStations: d.customStations.filter((c) => c.id !== id),
    }));
  };

  const saveKioChats = (kioChats: KioChatSession[]) => {
    setData((d) => ({ ...d, kioChats }));
  };

  // Peer actions
  const dismissNudgeToast = (id: string) => {
    setNudgeToasts((t) => t.filter((x) => x.id !== id));
  };

  const addPeerByCode = (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean || clean === myPeerProfile.friendCode) return;
    setData((d) => ({
      ...d,
      peerFriendCodes: d.peerFriendCodes.includes(clean)
        ? d.peerFriendCodes
        : [...d.peerFriendCodes, clean],
    }));
  };

  const removePeer = (peerId: string) => {
    setData((d) => ({
      ...d,
      peerFriendCodes: d.peerFriendCodes.filter((c) => c !== peerId),
      pinnedPeerIds: d.pinnedPeerIds.filter((p) => p !== peerId),
    }));
  };

  const togglePinPeer = (peerId: string) => {
    setData((d) => ({
      ...d,
      pinnedPeerIds: d.pinnedPeerIds.includes(peerId)
        ? d.pinnedPeerIds.filter((p) => p !== peerId)
        : [...d.pinnedPeerIds, peerId],
    }));
  };

  const sendNudgeToPeer = (peerId: string, message = 'Lock in! Your study buddy nudged you.') => {
    const now = Date.now();
    const last = nudgeCooldownRef.current[peerId] || 0;
    if (now - last < 60_000) return false;
    nudgeCooldownRef.current[peerId] = now;

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          type: 'nudge',
          targetId: peerId,
          fromName: myPeerProfile.name,
          fromCode: myPeerProfile.friendCode,
          message,
        })
      );
    }
    if (firebaseConfigured && authUser && authUser.provider !== 'local-gmail') {
      sendFirestoreNudge(peerId, myPeerProfile.name, myPeerProfile.friendCode, message).catch(
        () => {}
      );
    }
    return true;
  };

  const toggleSamplePeers = () => {
    setData((d) => ({ ...d, samplePeersEnabled: !d.samplePeersEnabled }));
  };

  const stopMic = () => {
    voiceEngineRef.current?.stopTalking();
    setMicActive(false);
    setMicTargetPeerId(null);
  };

  const startPushToTalk = async (targetPeerId: string | null = null) => {
    setVoiceError(null);
    voiceEngineRef.current?.unlockAudio();
    const onlinePeers = peers.filter((p) => p.isOnline && p.status !== 'offline');
    const targetIds = targetPeerId
      ? [targetPeerId]
      : onlinePeers.map((p) => p.id);

    if (targetIds.length === 0) {
      setVoiceError('No online peers right now to hear you.');
      window.setTimeout(() => setVoiceError(null), 3000);
      return;
    }

    try {
      await voiceEngineRef.current?.startTalking(targetIds);
      setMicActive(true);
      setMicTargetPeerId(targetPeerId);
    } catch (err) {
      setMicActive(false);
      setVoiceError(
        err instanceof Error ? err.message : 'Microphone permission denied or unavailable.'
      );
      window.setTimeout(() => setVoiceError(null), 4000);
    }
  };

  const toggleMic = async (targetPeerId: string | null = null) => {
    if (micActive && micTargetPeerId === targetPeerId) {
      stopMic();
      return;
    }
    if (micActive) {
      stopMic();
    }
    await startPushToTalk(targetPeerId);
  };

  const unlockVoiceAudio = () => {
    voiceEngineRef.current?.unlockAudio();
  };

  // ================= LIVE STUDY PROOF (SCREEN + CAMERA SNAPSHOTS EVERY 30s) =================
  const screenStreamRef = useRef<MediaStream | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);

  const stopScreenProof = () => {
    screenStreamRef.current?.getTracks().forEach((t) => t.stop());
    screenStreamRef.current = null;
    setScreenProofEnabled(false);
    setScreenSnapUrl(undefined);
  };

  const stopCameraProof = () => {
    cameraStreamRef.current?.getTracks().forEach((t) => t.stop());
    cameraStreamRef.current = null;
    setCameraProofEnabled(false);
    setCameraSnapUrl(undefined);
  };

  const toggleScreenProof = async () => {
    if (screenProofEnabled) {
      stopScreenProof();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      screenStreamRef.current = stream;
      stream.getVideoTracks()[0]?.addEventListener('ended', stopScreenProof);
      setScreenProofEnabled(true);
      const snap = await captureVideoFrameAsDataUrl(stream, 360, 0.55);
      if (snap) {
        setScreenSnapUrl(snap);
        setSnapUpdatedAt(Date.now());
      }
    } catch {
      stopScreenProof();
    }
  };

  const toggleCameraProof = async () => {
    if (cameraProofEnabled) {
      stopCameraProof();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, facingMode: 'user' },
        audio: false,
      });
      cameraStreamRef.current = stream;
      setCameraProofEnabled(true);
      const snap = await captureVideoFrameAsDataUrl(stream, 240, 0.55);
      if (snap) {
        setCameraSnapUrl(snap);
        setSnapUpdatedAt(Date.now());
      }
    } catch {
      stopCameraProof();
    }
  };

  useEffect(() => {
    if (!screenProofEnabled && !cameraProofEnabled) return;
    const captureBoth = async () => {
      if (screenStreamRef.current) {
        const s = await captureVideoFrameAsDataUrl(screenStreamRef.current, 360, 0.55);
        if (s) setScreenSnapUrl(s);
      }
      if (cameraStreamRef.current) {
        const c = await captureVideoFrameAsDataUrl(cameraStreamRef.current, 240, 0.55);
        if (c) setCameraSnapUrl(c);
      }
      setSnapUpdatedAt(Date.now());
    };
    const id = window.setInterval(() => void captureBoth(), 30_000);
    return () => window.clearInterval(id);
  }, [screenProofEnabled, cameraProofEnabled]);

  // ================= COMMUNITY CHAT + TOP-RIGHT POPUPS =================
  const [chatMessages, setChatMessages] = useState<CommunityChatMessage[]>([]);
  const [chatToasts, setChatToasts] = useState<CommunityChatMessage[]>([]);
  const seenChatIdsRef = useRef<Set<string>>(new Set());
  const chatMountedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    if (!authUser) {
      setChatMessages([]);
      return;
    }
    const unsub = subscribeCommunityChat((msgs) => {
      const safeMsgs = Array.isArray(msgs) ? msgs : [];
      setChatMessages(safeMsgs);
      for (const m of safeMsgs) {
        if (
          !seenChatIdsRef.current.has(m.id) &&
          m.senderId !== authUser.uid &&
          (m.timestamp || 0) >= chatMountedAtRef.current
        ) {
          seenChatIdsRef.current.add(m.id);
          setChatToasts((prev) => [...prev.slice(-3), m]);
          window.setTimeout(() => {
            setChatToasts((prev) => prev.filter((t) => t.id !== m.id));
          }, 6000);
        } else {
          seenChatIdsRef.current.add(m.id);
        }
      }
    });
    return () => unsub();
  }, [authUser]);

  const sendChatMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const senderId = authUser?.uid || myPeerProfile.id;
    const senderName = myPeerProfile.name || 'Student';
    await sendCommunityChatMessage({ senderId, senderName, text: clean });
  };

  const dismissChatToast = (id: string) => {
    setChatToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const openAddTaskModal = (dateStr?: string) => {
    setAddTaskInitialDate(dateStr || logicalToday);
    setAddTaskModalOpen(true);
  };

  return React.createElement(
    ChaosContext.Provider,
    {
      value: {
        data,
        activeView,
        setActiveView,
        sidebarCollapsed,
        setSidebarCollapsed,
        addTaskModalOpen,
        setAddTaskModalOpen,
        addTaskInitialDate,
        openAddTaskModal,
        dailySummaryOpen,
        setDailySummaryOpen,
        radioOpen,
        setRadioOpen,
        kioOpen,
        setKioOpen,
        authUser,
        authModalOpen,
        setAuthModalOpen,
        firebaseConfigured,
        firebaseConfig,
        saveFirebaseConfig,
        signInWithGoogle,
        signInWithGmailPassword,
        signUpWithGmailPassword,
        signInLocalGmail,
        logoutUser,
        syncCloudNow,
        updateSettings,
        resetAllData,
        importAllData,
        addSubject,
        updateSubject,
        deleteSubject,
        addTask,
        toggleTask,
        updateTask,
        deleteTask,
        addTarget,
        moveTarget,
        deleteTarget,
        timer,
        setTimerMode,
        setCustomMinutes,
        setTimerSubject,
        setLinkedTask,
        setZenMode,
        startOrResumeTimer,
        pauseTimer,
        saveStoppedSession,
        discardStoppedSession,
        incrementSessionQuestion,
        setSessionQuestionsSolved,
        commitSessionQuestions,
        undoSessionQuestions,
        resetDailyQuestionsForDate,
        addManualSession,
        deleteSession,
        updateChapterProgress,
        addChapter,
        renameChapter,
        resetSyllabusProgress,
        setTrackerFields,
        addMockTest,
        deleteMockTest,
        addMockCategory,
        addErrorLog,
        deleteErrorLog,
        setDailyQuestionCount,
        incrementDailyQuestion,
        allRadioStations,
        addCustomStation,
        deleteCustomStation,
        saveKioChats,
        wsConnected,
        peers,
        myPeerProfile,
        nudgeToasts,
        dismissNudgeToast,
        addPeerByCode,
        removePeer,
        togglePinPeer,
        sendNudgeToPeer,
        toggleSamplePeers,
        micActive,
        micTargetPeerId,
        speakingPeerIds,
        audioBlocked,
        voiceError,
        toggleMic,
        startPushToTalk,
        stopMic,
        unlockVoiceAudio,
        screenProofEnabled,
        cameraProofEnabled,
        toggleScreenProof,
        toggleCameraProof,
        chatMessages,
        chatToasts,
        sendChatMessage,
        dismissChatToast,
        logicalToday,
        analytics,
      },
    },
    children
  );
};

export function useChaos(): ChaosContextValue {
  const ctx = useContext(ChaosContext);
  if (!ctx) throw new Error('useChaos must be used inside ChaosProvider');
  return ctx;
}
