export type NavView =
  | 'planner'
  | 'targets'
  | 'timer'
  | 'syllabus'
  | 'resources'
  | 'stats-mocks'
  | 'stats-errors'
  | 'stats-questions'
  | 'peers'
  | 'leaderboard'
  | 'settings'
  | 'support';

export type ThemeId =
  | 'default'
  | 'matcha'
  | 'cobalt'
  | 'crimson'
  | 'monochrome'
  | 'neumorphism'
  | 'kawaii';

export type FontId =
  | 'inter'
  | 'outfit'
  | 'roboto'
  | 'poppins'
  | 'spacegrotesk'
  | 'comicsans';

export type SubjectColorKey =
  | 'rose'
  | 'amber'
  | 'emerald'
  | 'blue'
  | 'violet'
  | 'pink'
  | 'teal'
  | 'orange'
  | 'cyan'
  | 'purple';

export interface SubjectDef {
  id: string;
  name: string;
  short: string;
  colorKey: SubjectColorKey;
  isDefault?: boolean;
}

export interface StudyTask {
  id: string;
  title: string;
  subjectId: string;
  date: string; // YYYY-MM-DD
  durationMinutes: number;
  timeSlot?: string; // HH:mm
  repeat?: 'none' | 'daily' | 'weekdays' | 'weekly';
  completed: boolean;
  isDayPlan?: boolean;
  createdAt: number;
}

export type TargetTimeframe = 'weekly' | 'longterm';
export type TargetColumn = 'todo' | 'inprogress' | 'done';

export interface StudyTarget {
  id: string;
  title: string;
  timeframe: TargetTimeframe;
  type: 'Standard' | 'Milestone';
  column: TargetColumn;
  createdAt: number;
}

export type TimerMode = 'flow' | 'pomodoro' | 'custom';

export interface TimerSession {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: number; // ms
  endTime: number; // ms
  durationSeconds: number;
  subjectId: string;
  mode: TimerMode;
  linkedTaskId?: string;
  linkedTaskTitle?: string;
  questionsSolved?: number;
  note?: string;
}

export type ChapterPriority = 'A' | 'B' | 'C' | 'D';
export type ChapterStatus = 'todo' | 'doing' | 'done' | 'mastered';

export interface ChapterResource {
  id: string;
  title: string;
  type: 'Video' | 'PDF' | 'Notes' | 'Link';
  url: string;
  scope?: string;
}

export interface ChapterTopic {
  id: string;
  title: string;
  done: boolean;
  hidden?: boolean;
}

export interface ChapterTrackerField {
  id: string;
  label: string;
  short: string;
  kind: 'target-counter' | 'counter' | 'checkbox';
  enabled: boolean;
  builtIn?: boolean;
}

export interface ChapterProgress {
  status: ChapterStatus;
  priority: ChapterPriority;
  hidden?: boolean;
  order?: number;
  counts: Record<string, number>;
  targets: Record<string, number>;
  checks: Record<string, boolean>;
  topics: ChapterTopic[];
  resources: ChapterResource[];
}

export interface SyllabusChapterDef {
  id: string;
  name: string;
  priority: ChapterPriority;
  unitName: string;
  subjectId: string;
  defaultTopics?: string[];
  isCustom?: boolean;
}

export interface MockTestScore {
  subjectId: string;
  obtained: number;
  max: number;
  attempted?: number;
  correct?: number;
}

export interface MockTestEntry {
  id: string;
  title: string;
  category: string;
  date: string; // YYYY-MM-DD
  scores: MockTestScore[];
  totalObtained: number;
  totalMax: number;
  attempted: number;
  correct: number;
  createdAt: number;
}

export type MistakeType = 'Conceptual' | 'Calculative' | 'Silly Mistake' | 'Formula';

export interface ErrorLogEntry {
  id: string;
  subjectId: string;
  chapterId?: string;
  chapterName: string;
  mistakeType: MistakeType;
  mockTestId?: string;
  mockTestTitle?: string;
  description: string;
  date: string; // YYYY-MM-DD
  createdAt: number;
}

export interface DailyQuestionsLog {
  date: string; // YYYY-MM-DD
  counts: Record<string, number>;
}

export type PeerStatusKind = 'flow' | 'pomodoro' | 'break' | 'mock' | 'exam' | 'idle' | 'offline';
export type PeerBannerTheme = 'default' | 'lavender' | 'rose' | 'emerald' | 'sky';
export type PeerAvatarShape = 'circle' | 'squircle';

export interface PeerSharedTask {
  id: string;
  title: string;
  subjectId: string;
  completed: boolean;
}

export interface PeerProfile {
  id: string;
  friendCode: string;
  name: string;
  email?: string;
  photoURL?: string;
  avatarUrl?: string;
  customStatus?: string;
  customBadge?: string;
  targetExam: string;
  status: PeerStatusKind;
  statusLabel: string;
  screenSnapUrl?: string;
  cameraSnapUrl?: string;
  snapUpdatedAt?: number;
  subjectId?: string;
  currentTaskTitle?: string;
  sessionStartedAt?: number;
  elapsedBaseSeconds?: number;
  todayStudySeconds: number;
  streakDays: number;
  bannerTheme: PeerBannerTheme;
  bannerUrl?: string;
  avatarShape: PeerAvatarShape;
  avatarEmoji?: string;
  shareTasks: boolean;
  tasks: PeerSharedTask[];
  lastSeenAt: number;
  pinned?: boolean;
  isOnline?: boolean;
  micActive?: boolean;
}

export interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  provider: 'google' | 'gmail-password' | 'local-gmail';
}

export interface FirebaseConfigInput {
  apiKey: string;
  authDomain: string;
  databaseURL?: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

export interface RadioStation {
  id: string;
  name: string;
  category: 'lofi' | 'electronic' | 'classical' | 'ambient' | 'custom';
  youtubeId?: string;
  customUrl?: string;
}

export interface KioMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imageBase64?: string;
  timestamp: number;
}

export interface KioChatSession {
  id: string;
  title: string;
  messages: KioMessage[];
  updatedAt: number;
}

export interface UserSettings {
  onboarded: boolean;
  displayName: string;
  email: string;
  targetExam: 'JEE Main' | 'JEE Advanced' | 'NEET' | 'Custom';
  targetSession: 'Jan' | 'April' | 'Exact Date';
  targetYear: '2026' | '2027' | '2028';
  examDate: string; // YYYY-MM-DD
  darkMode: boolean;
  theme: ThemeId;
  font: FontId;
  showCountdown: boolean;
  countdownBannerUrl: string;
  backgroundUrl: string;
  backgroundOpacity: number;
  enableMusicWidget: boolean;
  enableKioWidget: boolean;
  dayRolloverHour: number; // 0..6
  dailyQuestionTarget: number;
  sessionQuestionTarget: number;
  showDailyQuestionsInTimer: boolean;
  breakOvertimeCounter: boolean;
  alertSound: 'Modern Chime (Harmonic)' | 'Soft Zen Bell' | 'Digital Crisp';
  alertVolume: number; // 0..100
  pomodoroStudyMins: number;
  pomodoroBreakMins: number;
  kioApiKey: string;
  kioCustomInstructions: string;
  myFriendCode: string;
  myBannerTheme: PeerBannerTheme;
  myBannerUrl: string;
  myAvatarShape: PeerAvatarShape;
  myAvatarEmoji: string;
  myAvatarUrl: string;
  myCustomStatus: string;
  myCustomBadge: string;
  shareTasksWithPeers: boolean;
  allowPeerNotifications: boolean;
}
