import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Bot,
  ExternalLink,
  FileText,
  FolderOpen,
  HelpCircle,
  Plus,
  Trash2,
} from 'lucide-react';

type ResourceCategory = 'theory' | 'pyq' | 'reading' | 'doubt';

interface ResourceItem {
  id: string;
  title: string;
  url: string;
  category: ResourceCategory;
  builtin?: boolean;
}

const CUSTOM_RESOURCES_KEY = 'windhuji_custom_resources_v1';

const BUILTIN_RESOURCES: ResourceItem[] = [
  {
    id: 'builtin-pw',
    title: 'PW Live',
    url: 'https://pw.live',
    category: 'theory',
    builtin: true,
  },
  {
    id: 'builtin-examtro',
    title: 'Examtro (Free PYQ)',
    url: 'https://examtro.online/dashboard',
    category: 'pyq',
    builtin: true,
  },
  {
    id: 'builtin-chatgpt',
    title: 'ChatGPT',
    url: 'https://chatgpt.com',
    category: 'doubt',
    builtin: true,
  },
  {
    id: 'builtin-gemini',
    title: 'Gemini',
    url: 'https://gemini.google.com',
    category: 'doubt',
    builtin: true,
  },
  {
    id: 'builtin-grok',
    title: 'Grok',
    url: 'https://grok.com',
    category: 'doubt',
    builtin: true,
  },
];

const CATEGORIES: {
  id: ResourceCategory;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'theory',
    label: 'Theory',
    subtitle: 'Lectures, batches & core concepts',
    icon: <BookOpen className="w-4 h-4 text-brand-500" />,
  },
  {
    id: 'pyq',
    label: 'PYQ',
    subtitle: 'Previous year questions & tests',
    icon: <FileText className="w-4 h-4 text-rose-500" />,
  },
  {
    id: 'reading',
    label: 'Reading',
    subtitle: 'Notes, NCERTs & revision sheets',
    icon: <FolderOpen className="w-4 h-4 text-amber-500" />,
  },
  {
    id: 'doubt',
    label: 'Doubt',
    subtitle: 'Instant AI doubt solving',
    icon: <HelpCircle className="w-4 h-4 text-emerald-500" />,
  },
];

export const ResourcesView: React.FC = () => {
  const [customItems, setCustomItems] = useState<ResourceItem[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_RESOURCES_KEY);
      return raw ? (JSON.parse(raw) as ResourceItem[]) : [];
    } catch {
      return [];
    }
  });

  const [addingCat, setAddingCat] = useState<ResourceCategory | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [urlInput, setUrlInput] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_RESOURCES_KEY, JSON.stringify(customItems));
    } catch {
      // ignore storage errors
    }
  }, [customItems]);

  const allItems = [...BUILTIN_RESOURCES, ...customItems];

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingCat || !titleInput.trim() || !urlInput.trim()) return;
    let cleanUrl = urlInput.trim();
    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = `https://${cleanUrl}`;
    }
    setCustomItems((prev) => [
      ...prev,
      {
        id: `res_${Date.now()}`,
        title: titleInput.trim(),
        url: cleanUrl,
        category: addingCat,
      },
    ]);
    setTitleInput('');
    setUrlInput('');
    setAddingCat(null);
  };

  const removeCustom = (id: string) => {
    setCustomItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Resources
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Quick-access Theory, PYQ, Reading & AI Doubt links — add your own anytime.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {CATEGORIES.map((cat) => {
          const items = allItems.filter((i) => i.category === cat.id);
          const isAdding = addingCat === cat.id;

          return (
            <div
              key={cat.id}
              className="glass-card rounded-3xl p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center">
                      {cat.icon}
                    </div>
                    <div>
                      <h2 className="text-base font-extrabold tracking-tight">
                        {cat.label}
                      </h2>
                      <p className="text-[11px] text-zinc-500">{cat.subtitle}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingCat(isAdding ? null : cat.id);
                      setTitleInput('');
                      setUrlInput('');
                    }}
                    className="px-3 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider border border-brand-500/30 text-brand-500 hover:bg-brand-500 hover:text-white transition-colors flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                </div>

                {isAdding && (
                  <form
                    onSubmit={handleAdd}
                    className="p-3 rounded-2xl bg-zinc-50 dark:bg-black/30 border border-zinc-200 dark:border-white/10 space-y-2"
                  >
                    <input
                      type="text"
                      value={titleInput}
                      onChange={(e) => setTitleInput(e.target.value)}
                      placeholder="Link name (e.g. HC Verma PDF)"
                      className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-xs"
                      required
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        placeholder="https://..."
                        className="flex-1 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-xs"
                        required
                      />
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 rounded-xl bg-brand-500 text-white text-xs font-extrabold"
                      >
                        Save
                      </button>
                    </div>
                  </form>
                )}

                {items.length === 0 ? (
                  <div className="py-6 text-center text-xs text-zinc-400 rounded-2xl border border-dashed border-zinc-200 dark:border-white/10">
                    No links yet — click <strong>+ Add</strong> to save your favorite {cat.label.toLowerCase()} link.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-zinc-50/80 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/10 hover:border-brand-500 transition-colors"
                      >
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 min-w-0 flex items-center gap-2.5 group"
                        >
                          {cat.id === 'doubt' && (
                            <Bot className="w-4 h-4 text-emerald-500 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold truncate group-hover:text-brand-500 transition-colors">
                              {item.title}
                            </div>
                            <div className="text-[10px] text-zinc-400 truncate">
                              {item.url}
                            </div>
                          </div>
                        </a>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300 hover:text-brand-500"
                            title="Open link"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          {!item.builtin && (
                            <button
                              type="button"
                              onClick={() => removeCustom(item.id)}
                              className="p-1.5 rounded-xl text-zinc-400 hover:text-rose-500"
                              title="Remove"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
