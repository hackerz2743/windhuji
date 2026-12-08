import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Coffee,
  Edit3,
  Link2,
  MessageSquare,
  Mic,
  MicOff,
  Monitor,
  MoreHorizontal,
  Network,
  Pin,
  Send,
  Settings,
  SlidersHorizontal,
  Trash2,
  Trophy,
  User,
  UserPlus,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { useChaos } from '../store/useChaosStore';
import { PeerAvatarShape, PeerBannerTheme, PeerProfile, PeerStatusKind } from '../types/chaosprep';
import { formatHMS, formatRelativeSeen } from '../utils/helpers';

const BANNER_GRADIENTS: Record<PeerBannerTheme, string> = {
  default: 'linear-gradient(135deg, rgba(225,29,72,0.75), rgba(24,24,27,0.92))',
  lavender: 'linear-gradient(135deg, rgba(139,92,246,0.75), rgba(24,24,27,0.92))',
  rose: 'linear-gradient(135deg, rgba(244,63,94,0.75), rgba(24,24,27,0.92))',
  emerald: 'linear-gradient(135deg, rgba(16,185,129,0.75), rgba(24,24,27,0.92))',
  sky: 'linear-gradient(135deg, rgba(59,130,246,0.75), rgba(24,24,27,0.92))',
};

function formatDynamicTotal(totalSeconds: number, live = false): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return live ? `${h}H ${m}M ${sec}S` : `${h}H ${m}M`;
  if (m > 0) return live ? `${m}M ${sec}S` : `${m}M`;
  return live ? `${sec}S` : '0M';
}

function getStatusBadge(status: PeerStatusKind, label: string, lastSeenAt: number) {
  switch (status) {
    case 'flow':
    case 'pomodoro':
    case 'mock':
    case 'exam':
      return {
        text: label.toUpperCase(),
        cls: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/30',
        dot: 'bg-rose-500 animate-ping',
        solidDot: 'bg-rose-500',
      };
    case 'break':
      return {
        text: label.toUpperCase(),
        cls: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
        dot: 'bg-emerald-500 animate-pulse',
        solidDot: 'bg-emerald-500',
      };
    case 'idle':
      return {
        text: 'ONLINE',
        cls: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
        dot: 'bg-emerald-500',
        solidDot: 'bg-emerald-500',
      };
    default:
      return {
        text: formatRelativeSeen(lastSeenAt).toUpperCase(),
        cls: 'bg-zinc-200/70 dark:bg-white/5 text-zinc-500 border-zinc-300/60 dark:border-white/10',
        dot: 'bg-zinc-400',
        solidDot: 'bg-zinc-400',
      };
  }
}

export const PeersView: React.FC = () => {
  const {
    data,
    peers,
    myPeerProfile,
    authUser,
    setAuthModalOpen,
    updateSettings,
    addPeerByCode,
    removePeer,
    togglePinPeer,
    sendNudgeToPeer,
    micActive,
    micTargetPeerId,
    speakingPeerIds,
    toggleMic,
    startPushToTalk,
    stopMic,
    screenProofEnabled,
    cameraProofEnabled,
    toggleScreenProof,
    toggleCameraProof,
    chatMessages,
    sendChatMessage,
  } = useChaos();

  const [communityTab, setCommunityTab] = useState<'peers' | 'chat' | 'leaderboard'>('peers');
  const [chatInput, setChatInput] = useState('');

  const [liveOnly, setLiveOnly] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [addFriendOpen, setAddFriendOpen] = useState(false);
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [peerSettingsOpen, setPeerSettingsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [squadWebOpen, setSquadWebOpen] = useState(false);
  const [managePeer, setManagePeer] = useState<PeerProfile | null>(null);
  const [customNudgeMsg, setCustomNudgeMsg] = useState('Lock in! Time to study.');
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});
  const [nowTick, setNowTick] = useState(Date.now());

  // Edit profile draft states (for live preview!)
  const [draftName, setDraftName] = useState(data.settings.displayName);
  const [draftAvatarUrl, setDraftAvatarUrl] = useState(data.settings.myAvatarUrl || '');
  const [draftBannerUrl, setDraftBannerUrl] = useState(data.settings.myBannerUrl || '');
  const [draftStatus, setDraftStatus] = useState(data.settings.myCustomStatus || '');
  const [draftBadge, setDraftBadge] = useState(data.settings.myCustomBadge || '');
  const [draftShape, setDraftShape] = useState<PeerAvatarShape>(data.settings.myAvatarShape);
  const [draftBannerTheme, setDraftBannerTheme] = useState<PeerBannerTheme>(data.settings.myBannerTheme);
  const [draftEmoji, setDraftEmoji] = useState(data.settings.myAvatarEmoji);
  const [draftShareTasks, setDraftShareTasks] = useState(data.settings.shareTasksWithPeers);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const openEditProfile = () => {
    setDraftName(authUser?.displayName || data.settings.displayName);
    setDraftAvatarUrl(data.settings.myAvatarUrl || '');
    setDraftBannerUrl(data.settings.myBannerUrl || '');
    setDraftStatus(data.settings.myCustomStatus || '');
    setDraftBadge(data.settings.myCustomBadge || '');
    setDraftShape(data.settings.myAvatarShape);
    setDraftBannerTheme(data.settings.myBannerTheme);
    setDraftEmoji(data.settings.myAvatarEmoji);
    setDraftShareTasks(data.settings.shareTasksWithPeers);
    setProfileModalOpen(true);
  };

  const saveEditProfile = () => {
    updateSettings({
      displayName: draftName.trim() || 'Aspirant',
      myAvatarUrl: draftAvatarUrl.trim(),
      myBannerUrl: draftBannerUrl.trim(),
      myCustomStatus: draftStatus.slice(0, 60),
      myCustomBadge: draftBadge.slice(0, 12),
      myAvatarShape: draftShape,
      myBannerTheme: draftBannerTheme,
      myAvatarEmoji: draftEmoji || '🎯',
      shareTasksWithPeers: draftShareTasks,
    });
    setProfileModalOpen(false);
  };

  // Dynamic 1-second tick so live study timers count second-by-second
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Auto-add peer if URL contains ?peer=CODE
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pCode = params.get('peer');
    if (pCode) addPeerByCode(pCode);
  }, []);

  const sortedPeers = useMemo(() => {
    const rank = (p: PeerProfile) => {
      if (p.pinned) return 0;
      if (p.status === 'flow' || p.status === 'pomodoro' || p.status === 'mock' || p.status === 'exam')
        return 1;
      if (p.status === 'break' || p.status === 'idle') return 2;
      return 3;
    };
    return peers
      .filter((p) => {
        if (!liveOnly) return true;
        return p.status !== 'offline';
      })
      .sort((a, b) => rank(a) - rank(b));
  }, [peers, liveOnly]);

  const allowAlerts = async () => {
    if (typeof Notification !== 'undefined') {
      const perm = await Notification.requestPermission();
      updateSettings({ allowPeerNotifications: perm === 'granted' });
    } else {
      updateSettings({ allowPeerNotifications: true });
    }
  };

  const triggerNudge = (peer: PeerProfile, msg?: string) => {
    const ok = sendNudgeToPeer(peer.id, msg);
    if (ok) {
      setCooldowns((c) => ({ ...c, [peer.id]: Date.now() + 60_000 }));
    }
  };

  const rankMap = useMemo(() => {
    const all = [myPeerProfile, ...(Array.isArray(peers) ? peers : [])];
    const sorted = all
      .map((p) => {
        const isStudying =
          p.status !== 'idle' && p.status !== 'offline' && p.status !== 'break';
        const liveElapsed =
          isStudying && p.sessionStartedAt
            ? Math.max(
                p.elapsedBaseSeconds || 0,
                Math.floor((nowTick - p.sessionStartedAt) / 1000)
              )
            : 0;
        return { id: p.id, total: (p.todayStudySeconds || 0) + liveElapsed };
      })
      .sort((a, b) => b.total - a.total);
    const map = new Map<string, number>();
    sorted.forEach((entry, idx) => map.set(entry.id, idx + 1));
    return map;
  }, [myPeerProfile, peers, nowTick]);

  const renderPeerCard = (peer: PeerProfile, isSelf: boolean, previewMode = false) => {
    const isStudying =
      peer.status === 'flow' ||
      peer.status === 'pomodoro' ||
      peer.status === 'mock' ||
      peer.status === 'exam' ||
      peer.status === 'break';

    const liveElapsed =
      isStudying && peer.sessionStartedAt
        ? Math.max(0, Math.floor((nowTick - peer.sessionStartedAt) / 1000))
        : 0;

    const totalDynamicSeconds = peer.todayStudySeconds + liveElapsed;
    const st = getStatusBadge(peer.status, peer.statusLabel, peer.lastSeenAt);
    const safeTasks = Array.isArray(peer.tasks) ? peer.tasks : [];
    const doneTasks = safeTasks.filter((t) => t.completed).length;
    const taskPct = safeTasks.length ? Math.round((doneTasks / safeTasks.length) * 100) : 0;
    const onCooldown = (cooldowns[peer.id] || 0) > nowTick;
    const cooldownSec = onCooldown ? Math.ceil(((cooldowns[peer.id] || 0) - nowTick) / 1000) : 0;

    const avatarSrc = peer.avatarUrl || peer.photoURL;
    const peerSpeaking = speakingPeerIds.includes(peer.id) || Boolean(peer.micActive);
    const talkingToThisPeer = micActive && micTargetPeerId === peer.id;
    const isPeerOnline = peer.status !== 'offline';
    const rank = !previewMode ? rankMap.get(peer.id) : undefined;
    const isLeader = rank === 1;

    return (
      <div
        key={peer.id}
        className={`glass-card rounded-3xl overflow-hidden flex flex-col animate-view-enter transition-all ${
          peerSpeaking
            ? 'ring-2 ring-emerald-500 border-emerald-500'
            : talkingToThisPeer
              ? 'ring-2 ring-brand-500'
              : ''
        }`}
      >
        {/* Top Banner */}
        <div
          className="h-24 relative p-3 flex items-start justify-end"
          style={{
            backgroundImage: peer.bannerUrl
              ? `linear-gradient(to bottom, rgba(0,0,0,0.08), rgba(0,0,0,0.45)), url(${peer.bannerUrl})`
              : BANNER_GRADIENTS[peer.bannerTheme] || BANNER_GRADIENTS.default,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {!previewMode && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-zinc-900/75 backdrop-blur-md text-white text-[10px] font-extrabold border border-white/15">
              {isSelf ? (
                <button
                  type="button"
                  onClick={openEditProfile}
                  className="flex items-center gap-1 hover:text-brand-300"
                >
                  <Edit3 className="w-3 h-3" /> EDIT
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!isPeerOnline}
                    onClick={() => void toggleMic(peer.id)}
                    title={
                      !isPeerOnline
                        ? 'Peer is offline'
                        : talkingToThisPeer
                          ? 'Stop talking to peer'
                          : 'Talk live to this peer'
                    }
                    className={`p-0.5 rounded transition-colors disabled:opacity-35 ${
                      talkingToThisPeer
                        ? 'bg-brand-500 text-white animate-pulse'
                        : peerSpeaking
                          ? 'text-emerald-400'
                          : 'text-white/80 hover:text-emerald-300'
                    }`}
                  >
                    {talkingToThisPeer ? (
                      <Mic className="w-3 h-3" />
                    ) : (
                      <MicOff className="w-3 h-3" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => togglePinPeer(peer.id)}
                    title={peer.pinned ? 'Unpin' : 'Pin'}
                    className={`p-0.5 rounded ${peer.pinned ? 'text-amber-400' : 'text-white/80 hover:text-white'}`}
                  >
                    <Pin className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={onCooldown}
                    onClick={() => triggerNudge(peer)}
                    title={onCooldown ? `Wait ${cooldownSec}s` : 'Nudge peer'}
                    className="p-0.5 rounded text-white/80 hover:text-brand-300 disabled:opacity-35"
                  >
                    <Bell className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setManagePeer(peer)}
                    title="More options"
                    className="p-0.5 rounded text-white/80 hover:text-white"
                  >
                    <MoreHorizontal className="w-3 h-3" />
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="px-5 pb-5 flex-1 flex flex-col justify-between space-y-3.5">
          <div>
            {/* Overlapping Avatar */}
            <div className="-mt-8 mb-2.5 flex items-end justify-between relative z-10">
              <div
                className={`w-16 h-16 bg-zinc-900 text-2xl flex items-center justify-center overflow-hidden border-[3px] border-white dark:border-[#141417] shadow-lg ${
                  peer.avatarShape === 'squircle' ? 'rounded-2xl' : 'rounded-full'
                }`}
              >
                {avatarSrc ? (
                  <img src={avatarSrc} alt={peer.name} className="w-full h-full object-cover" />
                ) : (
                  <span>{peer.avatarEmoji || peer.name.slice(0, 1).toUpperCase()}</span>
                )}
              </div>
              {isStudying && (
                <div className="px-2.5 py-1 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-black tabular-nums flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  {formatHMS(liveElapsed)}
                </div>
              )}
            </div>

            {/* Name + Badge */}
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-extrabold tracking-tight">{peer.name}</h3>
              {rank === 1 && (
                <span className="px-2 py-0.5 rounded-full bg-sky-500 text-white text-[9px] font-black uppercase tracking-wider shadow-[0_0_10px_rgba(56,189,248,0.8)]">
                  👑 #1 Leader
                </span>
              )}
              {rank === 2 && (
                <span className="px-2 py-0.5 rounded-full bg-zinc-200 dark:bg-white/15 text-zinc-800 dark:text-zinc-200 text-[9px] font-black uppercase tracking-wider">
                  🥈 #2
                </span>
              )}
              {rank === 3 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-600/20 text-amber-700 dark:text-amber-300 text-[9px] font-black uppercase tracking-wider">
                  🥉 #3
                </span>
              )}
              {peer.customBadge && (
                <span className="px-2 py-0.5 rounded-md bg-zinc-900 text-white text-[9px] font-black uppercase tracking-wider">
                  {peer.customBadge}
                </span>
              )}
            </div>

            {/* Custom Status / Bio */}
            <p className="text-xs text-zinc-500 mt-0.5 line-clamp-1">
              {peer.customStatus || (isStudying && peer.currentTaskTitle ? peer.currentTaskTitle : peer.targetExam)}
            </p>

            {/* Status & Dynamic Time Pills */}
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${st.cls}`}
              >
                <span className="relative flex h-2 w-2">
                  <span className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${st.dot}`} />
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${st.solidDot}`} />
                </span>
                {st.text}
              </span>

              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] text-zinc-700 dark:text-zinc-200 tabular-nums">
                <Clock className="w-3 h-3 text-rose-500" />
                {formatDynamicTotal(totalDynamicSeconds, isStudying)}
              </span>

              {(peerSpeaking || (isSelf && micActive)) && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 animate-pulse">
                  <Volume2 className="w-3 h-3" />
                  {isSelf ? 'MIC LIVE' : 'SPEAKING LIVE'}
                </span>
              )}
            </div>
          </div>

          {/* Inner Tasks Box (Free Day vs Daily Completion) */}
          {(peer.screenSnapUrl || peer.cameraSnapUrl) && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 px-1">
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Study Proof · 30s
                </span>
                {peer.snapUpdatedAt && (
                  <span className="text-zinc-400">
                    {new Date(peer.snapUpdatedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                )}
              </div>
              <div className="relative rounded-xl overflow-hidden bg-zinc-900 aspect-video">
                {peer.screenSnapUrl ? (
                  <img
                    src={peer.screenSnapUrl}
                    alt={`${peer.name} screen`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src={peer.cameraSnapUrl}
                    alt={`${peer.name} camera`}
                    className="w-full h-full object-cover"
                  />
                )}
                {peer.screenSnapUrl && peer.cameraSnapUrl && (
                  <img
                    src={peer.cameraSnapUrl}
                    alt={`${peer.name} cam`}
                    className="absolute bottom-1.5 right-1.5 w-14 h-10 rounded-lg object-cover border-2 border-white shadow-md"
                  />
                )}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-zinc-200/80 dark:border-white/[0.07] bg-zinc-50/80 dark:bg-[#0d0d10] p-3.5">
            {!peer.shareTasks || safeTasks.length === 0 ? (
              <div className="py-3 text-center space-y-1 text-zinc-400">
                <Coffee className="w-4 h-4 mx-auto opacity-70" />
                <div className="text-xs font-extrabold text-zinc-700 dark:text-zinc-300">
                  Free Day
                </div>
                <div className="text-[10px]">No tasks scheduled for today</div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider">
                  <span className="text-zinc-500">Daily Completion</span>
                  <span>
                    {doneTasks}/{safeTasks.length}{' '}
                    <span className="text-zinc-400 ml-1">{taskPct}%</span>
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-500 to-purple-500 transition-all duration-300"
                    style={{ width: `${taskPct}%` }}
                  />
                </div>
                <div className="space-y-1.5 max-h-24 overflow-y-auto pt-0.5">
                  {safeTasks.map((t) => (
                    <div key={t.id} className="flex items-center gap-2 text-xs">
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center text-[10px] font-black shrink-0 ${
                          t.completed
                            ? 'bg-emerald-500 text-white'
                            : 'border border-zinc-300 dark:border-zinc-700'
                        }`}
                      >
                        {t.completed ? '✓' : ''}
                      </span>
                      <span
                        className={`truncate ${
                          t.completed ? 'line-through text-zinc-400' : 'font-semibold'
                        }`}
                      >
                        {t.title}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Preview card inside Edit Profile Modal
  const livePreviewProfile: PeerProfile = {
    ...myPeerProfile,
    name: draftName.trim() || 'Aspirant',
    avatarUrl: draftAvatarUrl.trim() || undefined,
    bannerUrl: draftBannerUrl.trim() || undefined,
    customStatus: draftStatus,
    customBadge: draftBadge || undefined,
    avatarShape: draftShape,
    bannerTheme: draftBannerTheme,
    avatarEmoji: draftEmoji,
    shareTasks: draftShareTasks,
  };

  return (
    <div className="space-y-5">
      {/* Top Header + Identity Code Pill Card */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-black tracking-tight">Peers</h1>
          {!authUser && (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-brand-500 text-white text-xs font-bold shadow-sm hover:opacity-95"
            >
              Sign in with Google
            </button>
          )}
        </div>

        <div className="glass-card rounded-2xl px-4 py-2.5 flex flex-wrap items-center gap-3">
          <div>
            <div className="text-[9px] font-extrabold uppercase tracking-widest text-zinc-400">
              Your Identity Code
            </div>
            <div className="font-mono text-base font-black tracking-widest">
              {data.settings.myFriendCode}
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(
                `${window.location.origin}?peer=${data.settings.myFriendCode}`
              );
              setCopiedLink(true);
              setTimeout(() => setCopiedLink(false), 1600);
            }}
            className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/5 text-xs font-bold flex items-center gap-1.5 hover:border-brand-500/40"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Link2 className="w-3.5 h-3.5" />}
            {copiedLink ? 'Copied' : 'Link'}
          </button>

          <button
            type="button"
            onClick={() => setAddFriendOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add Friend
          </button>

          <button
            type="button"
            onClick={() => setSquadWebOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-extrabold flex items-center gap-1.5"
          >
            <Network className="w-3.5 h-3.5" /> Peer Web
          </button>
        </div>
      </div>

      {/* Sub-Toolbar Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLiveOnly((v) => !v)}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border flex items-center gap-1.5 transition-all ${
              liveOnly
                ? 'bg-brand-500 text-white border-brand-500'
                : 'bg-white/80 dark:bg-white/5 border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${liveOnly ? 'bg-white' : 'bg-emerald-500 animate-pulse'}`} />
            Live Only
          </button>

          <button
            type="button"
            onClick={() => setPeerSettingsOpen(true)}
            className="px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border bg-white/80 dark:bg-white/5 border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3 h-3" /> Settings
          </button>

          <button
            type="button"
            onClick={openEditProfile}
            className="px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border bg-white/80 dark:bg-white/5 border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5"
          >
            <User className="w-3 h-3" /> Profile
          </button>

          <button
            type="button"
            onClick={() => void toggleMic(null)}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border flex items-center gap-1.5 transition-all ${
              micActive && !micTargetPeerId
                ? 'bg-brand-500 text-white border-brand-500 animate-pulse'
                : 'bg-white/80 dark:bg-white/5 border-rose-200 dark:border-white/10 text-zinc-700 dark:text-zinc-200 hover:border-brand-500'
            }`}
          >
            {micActive && !micTargetPeerId ? (
              <Mic className="w-3 h-3" />
            ) : (
              <MicOff className="w-3 h-3 text-brand-500" />
            )}
            {micActive && !micTargetPeerId ? 'Mic Live' : 'Unmute Mic'}
          </button>

          <button
            type="button"
            onMouseDown={() => void startPushToTalk(null)}
            onMouseUp={stopMic}
            onMouseLeave={stopMic}
            onTouchStart={(e) => {
              e.preventDefault();
              void startPushToTalk(null);
            }}
            onTouchEnd={stopMic}
            className="px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border border-zinc-800 dark:border-white/15 bg-zinc-900 text-white hover:bg-zinc-800 active:scale-95 select-none flex items-center gap-1.5 transition-all"
          >
            <Mic className="w-3 h-3 text-emerald-400" /> Hold to Talk
          </button>

          <button
            type="button"
            onClick={() => void toggleScreenProof()}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border flex items-center gap-1.5 transition-all ${
              screenProofEnabled
                ? 'bg-emerald-500 text-white border-emerald-500 animate-pulse'
                : 'bg-white/80 dark:bg-white/5 border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-200 hover:border-emerald-500'
            }`}
          >
            <Monitor className="w-3 h-3" /> {screenProofEnabled ? 'Screen Live' : 'Screen Proof'}
          </button>

          <button
            type="button"
            onClick={() => void toggleCameraProof()}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border flex items-center gap-1.5 transition-all ${
              cameraProofEnabled
                ? 'bg-emerald-500 text-white border-emerald-500 animate-pulse'
                : 'bg-white/80 dark:bg-white/5 border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-200 hover:border-emerald-500'
            }`}
          >
            <Camera className="w-3 h-3" /> {cameraProofEnabled ? 'Cam Live' : 'Cam Proof'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border bg-white/80 dark:bg-white/5 border-rose-200 dark:border-white/10 text-brand-500 flex items-center gap-1.5"
        >
          <BookOpen className="w-3 h-3" /> Guide
        </button>
      </div>

      {/* Enable Device Notifications Banner */}
      {!data.settings.allowPeerNotifications && (
        <div className="rounded-2xl border border-rose-200 dark:border-white/10 bg-white/80 dark:bg-white/[0.03] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs">
            <div className="w-8 h-8 rounded-xl bg-rose-500/12 text-rose-500 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <div className="font-extrabold">Enable Device Notifications</div>
              <div className="text-[11px] text-zinc-500">
                Let your peer wake you up when you&apos;re slacking. YOU CAN DISABLE NUDGES AT ANY TIME in Peer Settings above.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={allowAlerts}
            className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-extrabold shadow-sm"
          >
            Allow Alerts
          </button>
        </div>
      )}

      {/* #peer-grid (3 columns) */}
      <div id="peer-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {renderPeerCard(myPeerProfile, true)}
        {sortedPeers.map((peer) => renderPeerCard(peer, false))}
      </div>

      {sortedPeers.length === 0 && (
        <div className="glass-card rounded-3xl p-8 text-center text-xs text-zinc-500">
          <Users className="w-8 h-8 text-brand-500 mx-auto mb-2 opacity-75" />
          Anyone who joins this app automatically appears right here in Peers! Share your Identity Code ({data.settings.myFriendCode}) or Link with your friend.
        </div>
      )}

      {/* Two-Column Edit Profile Modal with Live Preview */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
          <div className="w-full max-w-3xl rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 sm:p-8 shadow-2xl animate-modal-pop max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-black">Edit profile</h3>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="p-2 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* Left Form */}
              <div className="space-y-4 text-xs">
                <div>
                  <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1">
                    Display name
                  </label>
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 font-bold"
                  />
                </div>

                <div>
                  <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1">
                    Avatar URL
                  </label>
                  <input
                    type="url"
                    value={draftAvatarUrl}
                    onChange={(e) => setDraftAvatarUrl(e.target.value)}
                    placeholder="https://example.com/photo.png (.png, .jpg, .gif, .webp)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1">
                    Banner URL
                  </label>
                  <input
                    type="url"
                    value={draftBannerUrl}
                    onChange={(e) => setDraftBannerUrl(e.target.value)}
                    placeholder="https://example.com/banner.jpg"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                  />
                </div>

                <div>
                  <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1">
                    Custom status
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value)}
                    placeholder="Live a life u could remember"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                  />
                  <div className="text-[10px] text-zinc-400 mt-1">
                    Max 60 characters ({draftStatus.length}/60)
                  </div>
                </div>

                {/* Collapsible Advanced Shape & Color Presets */}
                <button
                  type="button"
                  onClick={() => setAdvancedOpen((v) => !v)}
                  className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 hover:text-zinc-900 dark:hover:text-white pt-1"
                >
                  {advancedOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                  Advanced Shape &amp; Color Presets
                </button>

                {advancedOpen && (
                  <div className="p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-zinc-400 block mb-1">
                          Shape
                        </label>
                        <select
                          value={draftShape}
                          onChange={(e) => setDraftShape(e.target.value as PeerAvatarShape)}
                          className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-zinc-800 font-bold"
                        >
                          <option value="squircle">Squircle</option>
                          <option value="circle">Circle</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-zinc-400 block mb-1">
                          Emoji
                        </label>
                        <input
                          type="text"
                          value={draftEmoji}
                          onChange={(e) => setDraftEmoji(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-zinc-800 text-center"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-zinc-400 block mb-1">
                          Badge
                        </label>
                        <input
                          type="text"
                          maxLength={12}
                          value={draftBadge}
                          onChange={(e) => setDraftBadge(e.target.value)}
                          placeholder="JEE27"
                          className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-zinc-800 font-bold"
                        />
                      </div>
                    </div>

                    <div className="flex gap-1.5">
                      {(['default', 'lavender', 'rose', 'emerald', 'sky'] as PeerBannerTheme[]).map(
                        (bt) => (
                          <button
                            key={bt}
                            type="button"
                            onClick={() => setDraftBannerTheme(bt)}
                            className={`flex-1 py-1.5 rounded-lg capitalize font-bold border ${
                              draftBannerTheme === bt
                                ? 'border-brand-500 text-brand-500 bg-brand-500/10'
                                : 'border-transparent bg-white dark:bg-zinc-800'
                            }`}
                          >
                            {bt}
                          </button>
                        )
                      )}
                    </div>

                    <label className="flex items-center justify-between">
                      <span className="font-bold">Share Today&apos;s Tasks</span>
                      <input
                        type="checkbox"
                        checked={draftShareTasks}
                        onChange={(e) => setDraftShareTasks(e.target.checked)}
                        className="fancy-checkbox"
                      />
                    </label>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={saveEditProfile}
                    className="px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold shadow-sm"
                  >
                    Save changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfileModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 font-bold text-zinc-600 dark:text-zinc-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>

              {/* Right Live Preview */}
              <div className="space-y-2">
                <div className="text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">
                  Live Preview
                </div>
                {renderPeerCard(livePreviewProfile, true, true)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Friend Modal */}
      {addFriendOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!friendCodeInput.trim()) return;
              addPeerByCode(friendCodeInput);
              setFriendCodeInput('');
              setAddFriendOpen(false);
            }}
            className="w-full max-w-sm rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-4 text-xs animate-modal-pop"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Add Friend</h3>
              <button type="button" onClick={() => setAddFriendOpen(false)}>
                <X className="w-4 h-4 text-zinc-400" />
              </button>
            </div>
            <p className="text-zinc-500">
              Enter your friend&apos;s Identity Code (note: everyone signed into the app also appears automatically!).
            </p>
            <input
              type="text"
              value={friendCodeInput}
              onChange={(e) => setFriendCodeInput(e.target.value)}
              placeholder="e.g. CP-XXXXXX"
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-mono font-bold"
              autoFocus
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brand-500 text-white font-extrabold"
            >
              Add Peer
            </button>
          </form>
        </div>
      )}

      {/* Peer Settings Modal */}
      {peerSettingsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-4 text-xs animate-modal-pop">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Settings className="w-4 h-4 text-brand-500" /> Peer Settings
              </h3>
              <button type="button" onClick={() => setPeerSettingsOpen(false)}>
                <X className="w-4 h-4 text-zinc-400" />
              </button>
            </div>
            <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
              <span className="font-bold">Share Today&apos;s Tasks</span>
              <input
                type="checkbox"
                checked={data.settings.shareTasksWithPeers}
                onChange={(e) => updateSettings({ shareTasksWithPeers: e.target.checked })}
                className="fancy-checkbox"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl bg-zinc-100 dark:bg-zinc-900">
              <span className="font-bold">Allow Nudge Alerts</span>
              <input
                type="checkbox"
                checked={data.settings.allowPeerNotifications}
                onChange={(e) => updateSettings({ allowPeerNotifications: e.target.checked })}
                className="fancy-checkbox"
              />
            </label>
            <button
              type="button"
              onClick={() => setPeerSettingsOpen(false)}
              className="w-full py-2.5 rounded-xl bg-brand-500 text-white font-bold"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Guide Modal */}
      {guideOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-3 text-xs animate-modal-pop">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Peers Guide</h3>
              <button type="button" onClick={() => setGuideOpen(false)}>
                <X className="w-4 h-4 text-zinc-400" />
              </button>
            </div>
            <ul className="list-disc list-inside space-y-1.5 text-zinc-500">
              <li>Everyone who signs into the app automatically shows up live in <b>Peers</b>.</li>
              <li>Active timers tick dynamically second-by-second (`00:51` → `00:52`) so you see exact real-time focus.</li>
              <li>Click the <b>Bell</b> icon on any peer card to send a real-time wake-up nudge.</li>
              <li>Customize your Avatar URL, Banner URL, and Custom Status via <b>Edit</b>.</li>
            </ul>
          </div>
        </div>
      )}

      {/* Manage Peer Modal */}
      {managePeer && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-4 text-xs animate-modal-pop">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">{managePeer.name}</h3>
              <button type="button" onClick={() => setManagePeer(null)}>
                <X className="w-4 h-4 text-zinc-400" />
              </button>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase text-zinc-400 block">
                Custom Nudge Message
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={customNudgeMsg}
                  onChange={(e) => setCustomNudgeMsg(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900"
                />
                <button
                  type="button"
                  onClick={() => {
                    triggerNudge(managePeer, customNudgeMsg);
                    setManagePeer(null);
                  }}
                  className="px-3 py-2 rounded-xl bg-brand-500 text-white font-bold flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" /> Send
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                removePeer(managePeer.friendCode);
                setManagePeer(null);
              }}
              className="w-full py-2.5 rounded-xl bg-rose-500/15 text-rose-500 font-bold flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove Peer
            </button>
          </div>
        </div>
      )}

      {/* Peer Web Modal */}
      {squadWebOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 p-6 space-y-4 animate-modal-pop">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Network className="w-4 h-4 text-brand-500" /> Peer Web
              </h3>
              <button type="button" onClick={() => setSquadWebOpen(false)}>
                <X className="w-4 h-4 text-zinc-400" />
              </button>
            </div>
            <div className="h-64 rounded-2xl bg-zinc-950 relative flex items-center justify-center overflow-hidden border border-white/10">
              <div className="z-10 px-4 py-2 rounded-full bg-brand-500 text-white text-xs font-black shadow-lg">
                {myPeerProfile.name}
              </div>
              {peers.slice(0, 6).map((p, idx) => {
                const angle = (idx / Math.max(1, Math.min(6, peers.length))) * Math.PI * 2;
                const x = Math.cos(angle) * 105;
                const y = Math.sin(angle) * 78;
                return (
                  <div
                    key={p.id}
                    className="absolute px-3 py-1.5 rounded-full bg-zinc-900 border border-white/15 text-[11px] font-bold text-white shadow"
                    style={{ transform: `translate(${x}px, ${y}px)` }}
                  >
                    <span
                      className={`inline-block w-2 h-2 rounded-full mr-1.5 ${
                        p.isOnline ? 'bg-emerald-500' : 'bg-zinc-500'
                      }`}
                    />
                    {p.name}
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-zinc-500 text-center">
              Live peer network ({peers.length + 1} active nodes).
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
