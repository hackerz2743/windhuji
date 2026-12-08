import React, { useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  LogOut,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useChaos } from '../store/useChaosStore';

export const AuthModal: React.FC = () => {
  const {
    authUser,
    authModalOpen,
    setAuthModalOpen,
    firebaseConfigured,
    signInWithGoogle,
    signInWithGmailPassword,
    signUpWithGmailPassword,
    signInLocalGmail,
    logoutUser,
  } = useChaos();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!authModalOpen) return null;

  const handleGoogle = async () => {
    setError('');
    try {
      setLoading(true);
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid Gmail address.');
      return;
    }

    if (!firebaseConfigured) {
      signInLocalGmail(cleanEmail, name);
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    try {
      setLoading(true);
      if (mode === 'signup') {
        await signUpWithGmailPassword(cleanEmail, password, name);
      } else {
        await signInWithGmailPassword(cleanEmail, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[2rem] bg-white dark:bg-[#141417] border border-zinc-200 dark:border-white/10 shadow-2xl overflow-hidden animate-modal-pop">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-brand-500" />
            <h3 className="text-base font-extrabold">
              {authUser ? 'Account & Cloud Sync' : 'Sign in to WINDHUJI'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs max-h-[80vh] overflow-y-auto">
          {authUser ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-zinc-100 dark:bg-zinc-900 flex items-center gap-3">
                {authUser.photoURL ? (
                  <img
                    src={authUser.photoURL}
                    alt={authUser.displayName}
                    className="w-11 h-11 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-brand-500/20 text-brand-500 flex items-center justify-center font-black text-base">
                    {authUser.displayName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-extrabold text-sm truncate">{authUser.displayName}</div>
                  <div className="text-zinc-500 truncate">{authUser.email}</div>
                  <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-emerald-500">
                    <CheckCircle2 className="w-3 h-3" />
                    Cloud Sync &amp; Live Peers Active
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => logoutUser()}
                className="w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 font-bold flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          ) : (
            <>
              {/* Mode Tabs */}
              <div className="flex p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold">
                <button
                  type="button"
                  onClick={() => setMode('signin')}
                  className={`flex-1 py-1.5 rounded-lg ${
                    mode === 'signin' ? 'bg-brand-500 text-white' : 'text-zinc-500'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className={`flex-1 py-1.5 rounded-lg ${
                    mode === 'signup' ? 'bg-brand-500 text-white' : 'text-zinc-500'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 font-semibold">
                  {error}
                </div>
              )}

              <div className="space-y-4">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogle}
                  className="w-full py-3 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-extrabold flex items-center justify-center gap-2 shadow-md hover:opacity-95 transition-transform active:scale-98"
                >
                  <span className="w-4 h-4 rounded-full bg-brand-500 text-white text-[10px] font-black flex items-center justify-center">
                    G
                  </span>
                  Continue with Google (Gmail)
                </button>

                <div className="flex items-center gap-2 text-[10px] font-bold uppercase text-zinc-400">
                  <span className="flex-1 h-px bg-zinc-200 dark:bg-zinc-800" />
                  <span>or Email &amp; Password</span>
                  <span className="flex-1 h-px bg-zinc-200 dark:bg-zinc-800" />
                </div>

                <form onSubmit={handleEmailSubmit} className="space-y-3">
                  {mode === 'signup' && (
                    <div>
                      <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                        Your Name
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Bhavishy"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                      />
                    </div>
                  )}
                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                      Gmail Address
                    </label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@gmail.com"
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <KeyRound className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 font-bold"
                        required
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold shadow"
                  >
                    {mode === 'signup' ? 'Create Account' : 'Sign In with Email'}
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
