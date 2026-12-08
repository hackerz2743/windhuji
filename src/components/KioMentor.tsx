import React, { useMemo, useState } from 'react';
import {
  Bot,
  ExternalLink,
  History,
  Image as ImageIcon,
  Maximize2,
  MessageSquare,
  Minimize2,
  Plus,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useChaos } from '../store/useChaosStore';
import { KioChatSession, KioMessage } from '../types/chaosprep';
import { formatShortDuration, uid } from '../utils/helpers';

export const KioMentor: React.FC = () => {
  const {
    data,
    kioOpen,
    setKioOpen,
    setRadioOpen,
    updateSettings,
    saveKioChats,
    analytics,
    logicalToday,
    addTask,
    addTarget,
  } = useChaos();

  const [expanded, setExpanded] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [activeChatId, setActiveChatId] = useState<string>(data.kioChats[0]?.id || '');
  const [input, setInput] = useState('');
  const [apiKeyDraft, setApiKeyDraft] = useState(data.settings.kioApiKey);
  const [sending, setSending] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);

  const activeChat = useMemo(
    () => data.kioChats.find((c) => c.id === activeChatId) || null,
    [data.kioChats, activeChatId]
  );

  const weeklyHours = useMemo(() => {
    const total = analytics.last7Days.reduce((s, d) => s + d.seconds, 0);
    return formatShortDuration(total);
  }, [analytics.last7Days]);

  if (!data.settings.enableKioWidget) return null;

  const createNewChat = () => {
    const chat: KioChatSession = {
      id: uid('chat'),
      title: 'New Chat',
      messages: [],
      updatedAt: Date.now(),
    };
    saveKioChats([chat, ...data.kioChats]);
    setActiveChatId(chat.id);
    setHistoryOpen(false);
  };

  const sendMessage = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || sending) return;

    let targetChat = activeChat;
    let updatedChats = [...data.kioChats];
    if (!targetChat) {
      targetChat = {
        id: uid('chat'),
        title: clean.split(' ').slice(0, 3).join(' '),
        messages: [],
        updatedAt: Date.now(),
      };
      updatedChats = [targetChat, ...updatedChats];
      setActiveChatId(targetChat.id);
    }

    const userMsg: KioMessage = {
      id: uid('msg'),
      role: 'user',
      text: clean,
      imageBase64: attachedImage || undefined,
      timestamp: Date.now(),
    };

    const withUser = updatedChats.map((c) => {
      const msgs = Array.isArray(c.messages) ? c.messages : [];
      return c.id === targetChat!.id
        ? {
            ...c,
            title: msgs.length === 0 ? clean.split(' ').slice(0, 3).join(' ') : c.title,
            messages: [...msgs, userMsg],
            updatedAt: Date.now(),
          }
        : c;
    });
    saveKioChats(withUser);
    setInput('');
    setAttachedImage(null);
    setSending(true);

    let replyText = '';
    const apiKey = data.settings.kioApiKey.trim();

    if (apiKey) {
      try {
        const statsContext = `Student: ${data.settings.displayName}, Exam: ${data.settings.targetExam} ${data.settings.targetYear}. Focused today: ${formatShortDuration(analytics.todaySec)}. Streak: ${analytics.streak} days. 7-day total: ${weeklyHours}. Mocks taken: ${data.mockTests.length}. Error logs: ${data.errorLogs.length}. Custom instructions: ${data.settings.kioCustomInstructions || 'None'}.`;

        const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [
          { text: clean },
        ];
        if (userMsg.imageBase64) {
          const base64Data = userMsg.imageBase64.split(',')[1];
          if (base64Data) {
            parts.push({ inlineData: { mimeType: 'image/png', data: base64Data } });
          }
        }

        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: {
                parts: [
                  {
                    text: `You are Kio, WINDHUJI's sharp, concise JEE/NEET AI study mentor. Live student telemetry: ${statsContext}. If the user asks to add a task or target, append one or more action tags at the end of your reply: [[ACTION:{"type":"add_task","title":"Task title"}]] or [[ACTION:{"type":"add_target","title":"Target title","timeframe":"weekly"}]] (timeframe can be "weekly", "daily", or "monthly").`,
                  },
                ],
              },
              contents: [{ role: 'user', parts }],
            }),
          }
        );
        const json = await resp.json();
        replyText =
          json?.candidates?.[0]?.content?.parts?.[0]?.text ||
          json?.error?.message ||
          'Could not generate a response. Check your Gemini API key.';
      } catch {
        replyText = 'Network error calling Gemini API. Please check your key and connection.';
      }
    } else {
      // Helpful offline/no-key mentor fallback based on live local stats
      const todayTasksCount = data.tasks.filter((t) => t.date === logicalToday).length;
      replyText = `Here is your live snapshot (${weeklyHours} studied this week, ${analytics.streak}d streak, ${todayTasksCount} tasks scheduled today, ${data.mockTests.length} mocks logged).\n\nTo unlock full Gemini AI mentoring, paste your free Gemini API key above!`;
    }

    // Execute any [[ACTION:...]] emitted by AI, or direct natural-language add commands
    const executedNotes: string[] = [];
    const defaultSubjectId = data.subjects[0]?.id || 'Physics';

    const actionMatches = [...replyText.matchAll(/\[\[ACTION:(\{.*?\})\]\]/g)];
    if (actionMatches.length > 0) {
      for (const m of actionMatches) {
        try {
          const act = JSON.parse(m[1]) as {
            type?: string;
            title?: string;
            timeframe?: 'daily' | 'weekly' | 'monthly';
          };
          if (act.type === 'add_task' && act.title) {
            addTask({
              title: act.title,
              subjectId: defaultSubjectId,
              date: logicalToday,
              durationMinutes: 45,
              completed: false,
            });
            executedNotes.push(`✅ Added "${act.title}" to Today's Tasks`);
          } else if (act.type === 'add_target' && act.title) {
            const tf = 'weekly' as const;
            addTarget({
              title: act.title,
              timeframe: tf,
              column: 'todo',
              type: 'Standard',
            });
            executedNotes.push(`✅ Added "${act.title}" to ${tf} Targets`);
          }
        } catch {
          // ignore malformed action JSON
        }
      }
      replyText = replyText.replace(/\[\[ACTION:\{.*?\}\]\]/g, '').trim();
    } else {
      // Direct natural-language fallback (works with or without API key)
      const taskMatch = userMsg.text.match(/add\s+(.+?)\s+(?:in|to)\s+(?:today'?s?\s+)?tasks?/i);
      const targetMatch = userMsg.text.match(
        /add\s+(.+?)\s+(?:in|to)\s+(daily|weekly|monthly)\s+targets?/i
      );
      if (targetMatch) {
        const title = targetMatch[1].trim();
        const tf = 'weekly' as const;
        addTarget({
          title,
          timeframe: tf,
          column: 'todo',
          type: 'Standard',
        });
        executedNotes.push(`✅ Added "${title}" to ${tf} Targets`);
      } else if (taskMatch) {
        const title = taskMatch[1].trim();
        addTask({
          title,
          subjectId: defaultSubjectId,
          date: logicalToday,
          durationMinutes: 45,
          completed: false,
        });
        executedNotes.push(`✅ Added "${title}" to Today's Tasks`);
      }
    }

    if (executedNotes.length > 0) {
      replyText = `${executedNotes.join('\n')}${replyText ? `\n\n${replyText}` : ''}`;
    }

    const aiMsg: KioMessage = {
      id: uid('msg'),
      role: 'assistant',
      text: replyText,
      timestamp: Date.now(),
    };

    saveKioChats(
      withUser.map((c) =>
        c.id === targetChat!.id
          ? { ...c, messages: [...c.messages, aiMsg], updatedAt: Date.now() }
          : c
      )
    );
    setSending(false);
  };

  return (
    <>
      {kioOpen && (
        <div
          className={`fixed bottom-20 right-20 z-[80] rounded-3xl bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 shadow-2xl overflow-hidden flex ${
            expanded
              ? 'w-[680px] h-[560px] max-w-[calc(100vw-2.5rem)] max-h-[82vh]'
              : 'w-[380px] h-[520px] max-w-[calc(100vw-2.5rem)] max-h-[80vh]'
          }`}
        >
          {/* History Drawer */}
          {historyOpen && (
            <div className="w-48 border-r border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-black/30 p-3 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold">Chats</span>
                <button
                  type="button"
                  onClick={createNewChat}
                  className="p-1 rounded-lg bg-brand-500/15 text-brand-500"
                  title="New chat"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-1">
                {!data.kioChats || data.kioChats.length === 0 ? (
                  <p className="text-[11px] text-zinc-400 pt-4">
                    No saved chats yet. Start a new one!
                  </p>
                ) : (
                  data.kioChats.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setActiveChatId(c.id);
                        setHistoryOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-xl text-xs truncate ${
                        c.id === activeChatId
                          ? 'bg-brand-500/15 text-brand-500 font-bold'
                          : 'hover:bg-zinc-200/50 dark:hover:bg-white/5'
                      }`}
                    >
                      {c.title}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Main Kio Chat Panel */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Header */}
            <div className="px-4 py-3 border-b border-zinc-200 dark:border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-brand-500/15 text-brand-500 flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
                <span className="text-xs font-extrabold">Kio</span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-brand-500/15 text-brand-500">
                  BETA
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setHistoryOpen((v) => !v)}
                  title="Chat history"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                >
                  <History className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={createNewChat}
                  title="New chat"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded((e) => !e)}
                  title="Expand View"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                >
                  {expanded ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setKioOpen(false)}
                  title="Close"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {!data.settings.kioApiKey && (
                <div className="p-3 rounded-2xl bg-brand-500/10 border border-brand-500/25 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-brand-500">
                      Gemini API Key Required
                    </span>
                    <a
                      href="https://aistudio.google.com/app/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-bold text-brand-500 flex items-center gap-0.5 hover:underline"
                    >
                      Get free key → <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="password"
                      value={apiKeyDraft}
                      onChange={(e) => setApiKeyDraft(e.target.value)}
                      placeholder="Paste your API key..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => updateSettings({ kioApiKey: apiKeyDraft.trim() })}
                      className="px-3 py-1.5 rounded-lg bg-brand-500 text-white font-bold"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}

              {(!activeChat || !activeChat.messages || activeChat.messages.length === 0) ? (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-lg font-extrabold">Hey, I&apos;m Kio.</h4>
                    <p className="text-xs text-zinc-500">
                      I can see your stats in real-time ({weeklyHours} this week). Ask me anything.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {['Plan Tomorrow', 'Analyze Mock Test', 'Roast My Stats'].map((qa) => (
                      <button
                        key={qa}
                        type="button"
                        onClick={() => sendMessage(qa)}
                        className="p-2.5 rounded-2xl bg-zinc-100 dark:bg-zinc-900 hover:border-brand-500/40 border border-transparent text-left text-[11px] font-bold"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-brand-500 mb-1" />
                        {qa}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'How do I get started?',
                      'Log my latest mock test',
                      'Plan my first week',
                      'How does the timer work?',
                    ].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => sendMessage(chip)}
                        className="px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-900 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-brand-500/15 hover:text-brand-500"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {activeChat.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-2xl text-xs whitespace-pre-wrap leading-relaxed ${
                        m.role === 'user'
                          ? 'bg-brand-500 text-white ml-8'
                          : 'bg-zinc-100 dark:bg-zinc-900 mr-4'
                      }`}
                    >
                      {m.text}
                    </div>
                  ))}
                  {sending && (
                    <div className="text-[11px] text-zinc-400 animate-pulse">
                      Kio is thinking...
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="p-3 border-t border-zinc-200 dark:border-white/10 flex items-center gap-1.5"
            >
              <label
                title="Attach Image"
                className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-zinc-500 cursor-pointer hover:text-zinc-900 dark:hover:text-white"
              >
                <ImageIcon className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') setAttachedImage(reader.result);
                    };
                    reader.readAsDataURL(f);
                  }}
                />
              </label>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask Kio anything about your prep…"
                className="flex-1 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-xs focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending}
                className="p-2 rounded-xl bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        id="ai-chat-btn"
        type="button"
        onClick={() => {
          const next = !kioOpen;
          setKioOpen(next);
          if (next) setRadioOpen(false);
        }}
        title="AI Study Mentor — Kio"
        className={`chaos-fab fixed bottom-20 right-5 z-[75] w-12 h-12 rounded-full border shadow-xl flex items-center justify-center transition-all hover:scale-105 ${
          kioOpen
            ? 'bg-brand-500 text-white border-brand-400'
            : 'bg-white dark:bg-[#18181b] text-brand-500 border-zinc-200 dark:border-white/10'
        }`}
      >
        <MessageSquare className="w-5 h-5" />
      </button>
    </>
  );
};
