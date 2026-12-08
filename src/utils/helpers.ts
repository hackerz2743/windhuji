import { StudyTask, TimerSession } from '../types/chaosprep';

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export function generateFriendCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'CP-';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getLogicalDateStr(rolloverHour = 0, now = new Date()): string {
  const d = new Date(now);
  if (rolloverHour > 0 && d.getHours() < rolloverHour) {
    d.setDate(d.getDate() - 1);
  }
  return toDateStr(d);
}

export function addDaysStr(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toDateStr(dt);
}

export function getDaysRemaining(examDateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = examDateStr.split('-').map(Number);
  if (!y || !m || !d) return 118;
  const target = new Date(y, m - 1, d);
  const diff = Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

export function getMonthGridDates(year: number, month: number): Date[] {
  // Monday-first 6-week (42 cells) or 5-week grid
  const first = new Date(year, month, 1);
  const dayOfWeek = (first.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const start = new Date(year, month, 1 - dayOfWeek);
  const cells: Date[] = [];
  for (let i = 0; i < 42; i++) {
    const c = new Date(start);
    c.setDate(start.getDate() + i);
    cells.push(c);
  }
  return cells;
}

export function getWeekDates(anchorDateStr: string): Date[] {
  const [y, m, d] = anchorDateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = (dt.getDay() + 6) % 7; // Mon=0
  const mon = new Date(dt);
  mon.setDate(dt.getDate() - dow);
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(mon);
    x.setDate(mon.getDate() + i);
    return x;
  });
}

export function formatHMS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatShortDuration(totalSeconds: number): string {
  const mins = Math.round(totalSeconds / 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export function formatTime12h(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatRelativeSeen(ts: number): string {
  const diff = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `Seen ${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `Seen ${Math.floor(diff / 3600)}h ago`;
  return `Seen ${Math.floor(diff / 86400)}d ago`;
}

export function playAlertTone(
  preset: 'Modern Chime (Harmonic)' | 'Soft Zen Bell' | 'Digital Crisp' | 'Nudge',
  volume = 80
): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const gain = ctx.createGain();
    const vol = Math.max(0.02, Math.min(1, volume / 100)) * 0.35;
    gain.connect(ctx.destination);

    const playNote = (freq: number, start: number, dur: number, type: OscillatorType = 'sine') => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
      g.gain.setValueAtTime(0.001, ctx.currentTime + start);
      g.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur + 0.02);
    };

    if (preset === 'Modern Chime (Harmonic)') {
      playNote(523.25, 0, 0.5, 'sine');
      playNote(659.25, 0.14, 0.55, 'sine');
      playNote(783.99, 0.28, 0.8, 'triangle');
    } else if (preset === 'Soft Zen Bell') {
      playNote(432, 0, 1.3, 'sine');
      playNote(864, 0, 0.7, 'sine');
    } else if (preset === 'Digital Crisp') {
      playNote(880, 0, 0.14, 'square');
      playNote(1174.66, 0.18, 0.22, 'square');
    } else {
      // Nudge alert
      playNote(740, 0, 0.16, 'triangle');
      playNote(987.77, 0.15, 0.28, 'triangle');
      playNote(1174.66, 0.32, 0.35, 'sine');
    }
  } catch {
    // Ignore audio context errors when autoplay blocked
  }
}

export function generateIcs(tasks: StudyTask[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ChaosPrep//Study Planner//EN',
  ];
  for (const t of tasks) {
    const dt = t.date.replace(/-/g, '');
    const time = t.timeSlot ? t.timeSlot.replace(':', '') + '00' : '090000';
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${t.id}@chaosprep.in`);
    lines.push(`DTSTART:${dt}T${time}`);
    lines.push(`SUMMARY:${t.title.replace(/\n/g, ' ')}`);
    lines.push(`DESCRIPTION:Subject=${t.subjectId} | Duration=${t.durationMinutes}m`);
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function computeStudyAnalytics(sessions: TimerSession[], todayStr: string) {
  const byDate: Record<string, number> = {};
  const bySubject: Record<string, number> = {};
  const byHour: Record<number, number> = {};
  const byWeekday: Record<number, number> = {}; // 0=Sun..6=Sat

  for (const s of sessions) {
    byDate[s.date] = (byDate[s.date] || 0) + s.durationSeconds;
    bySubject[s.subjectId] = (bySubject[s.subjectId] || 0) + s.durationSeconds;
    const hr = new Date(s.startTime).getHours();
    byHour[hr] = (byHour[hr] || 0) + s.durationSeconds;
    const dow = new Date(s.startTime).getDay();
    byWeekday[dow] = (byWeekday[dow] || 0) + s.durationSeconds;
  }

  const todaySec = byDate[todayStr] || 0;

  // Study streak
  let streak = 0;
  let cursor = todayStr;
  if ((byDate[cursor] || 0) === 0) {
    cursor = addDaysStr(cursor, -1);
  }
  while ((byDate[cursor] || 0) > 0) {
    streak++;
    cursor = addDaysStr(cursor, -1);
  }

  // 7-day avg & peak
  let sevenSum = 0;
  let sevenPeak = 0;
  const last7Days: { date: string; label: string; seconds: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const dStr = addDaysStr(todayStr, -i);
    const sec = byDate[dStr] || 0;
    sevenSum += sec;
    if (sec > sevenPeak) sevenPeak = sec;
    const [y, m, d] = dStr.split('-').map(Number);
    const label = new Date(y, m - 1, d).toLocaleDateString([], { weekday: 'short' });
    last7Days.push({ date: dStr, label, seconds: sec });
  }
  const sevenAvg = sevenSum / 7;

  // 30-day momentum & consistency
  let activeDays30 = 0;
  let total30Sec = 0;
  const last30Days: { date: string; seconds: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    const dStr = addDaysStr(todayStr, -i);
    const sec = byDate[dStr] || 0;
    if (sec > 0) activeDays30++;
    total30Sec += sec;
    last30Days.push({ date: dStr, seconds: sec });
  }
  const consistency30 = Math.round((activeDays30 / 30) * 100);

  // Avg session
  const avgSessionSec = sessions.length
    ? sessions.reduce((a, b) => a + b.durationSeconds, 0) / sessions.length
    : 0;

  // Chronotype & Peak Focus Time
  let peakHour = -1;
  let peakHourSec = 0;
  for (const [h, sec] of Object.entries(byHour)) {
    if (sec > peakHourSec) {
      peakHourSec = sec;
      peakHour = Number(h);
    }
  }
  let chronotype = 'Balanced';
  if (peakHour >= 5 && peakHour < 11) chronotype = 'Early Bird';
  else if (peakHour >= 11 && peakHour < 17) chronotype = 'Day Grinder';
  else if (peakHour >= 17 && peakHour < 22) chronotype = 'Evening Owl';
  else if (peakHour >= 22 || (peakHour >= 0 && peakHour < 5)) chronotype = 'Night Owl';
  if (sessions.length === 0) chronotype = '—';

  const peakTimeLabel =
    peakHour < 0
      ? 'No data yet'
      : `${peakHour % 12 || 12}:00 ${peakHour >= 12 ? 'PM' : 'AM'}`;

  // Wknd vs Wkdy
  const wknd = (byWeekday[0] || 0) + (byWeekday[6] || 0);
  const wkdy = [1, 2, 3, 4, 5].reduce((sum, d) => sum + (byWeekday[d] || 0), 0);
  const wkndAvg = wknd / 2;
  const wkdyAvg = wkdy / 5;
  let wkndVsWkdy = '—';
  if (wknd > 0 || wkdy > 0) {
    wkndVsWkdy = wkndAvg >= wkdyAvg ? 'Weekend +' : 'Weekday +';
  }

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  let bestDay = 'No data yet';
  let bestDaySec = 0;
  for (const [d, sec] of Object.entries(byWeekday)) {
    if (sec > bestDaySec) {
      bestDaySec = sec;
      bestDay = dayNames[Number(d)];
    }
  }

  return {
    byDate,
    bySubject,
    todaySec,
    streak,
    sevenAvg,
    sevenPeak,
    last7Days,
    last30Days,
    total30Sec,
    consistency30,
    avgSessionSec,
    chronotype,
    peakTimeLabel,
    wkndVsWkdy,
    bestDay,
  };
}
