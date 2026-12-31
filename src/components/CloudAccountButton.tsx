import { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { Check, Cloud, CloudOff, LogIn, LogOut, RefreshCw } from 'lucide-react';

interface CloudAccountButtonProps {
  user: User | null;
  authReady: boolean;
  syncState: 'idle' | 'saving' | 'saved' | 'error';
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  errorMessage?: string | null;
}

export function CloudAccountButton({
  user,
  authReady,
  syncState,
  onSignIn,
  onSignOut,
  onSyncNow,
  errorMessage,
}: CloudAccountButtonProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  if (!authReady) {
    return (
      <div className="w-10 h-10 rounded-xl bg-white border-2 border-[#E5DCCB] flex items-center justify-center opacity-60">
        <Cloud className="w-4 h-4 text-[#526072]" />
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={user ? `Cloud save active for ${user.displayName || user.email || 'player'}` : 'Sign in to save progress in the cloud'}
        className={`h-10 px-2.5 sm:px-3 rounded-xl border-2 flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
          user
            ? syncState === 'error'
              ? 'bg-[#FFE4E6] border-[#FDA4AF] text-[#9F1239]'
              : 'bg-[#ECFDF3] border-[#86EFAC] text-[#14532D]'
            : 'bg-white border-[#E5DCCB] text-[#1E293B] hover:border-[#0284C7]'
        }`}
      >
        {user ? (
          syncState === 'saving' ? (
            <RefreshCw className="w-4 h-4 animate-spin text-[#15803D]" />
          ) : syncState === 'error' ? (
            <CloudOff className="w-4 h-4 text-[#E11D48]" />
          ) : (
            <Check className="w-4 h-4 text-[#15803D]" />
          )
        ) : (
          <Cloud className="w-4 h-4 text-[#0284C7]" />
        )}
        <span className="hidden sm:inline">{user ? 'Saved' : 'Sign in'}</span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white border-2 border-[#E5DCCB] shadow-xl p-4 z-50 animate-pop-in">
          {user ? (
            <div className="space-y-3">
              <div>
                <div className="text-xs font-bold text-[#15803D]">Cloud Save Connected</div>
                <div className="font-display text-base font-bold text-[#1E293B] truncate">
                  {user.displayName || 'Google Player'}
                </div>
                {user.email && (
                  <div className="text-xs font-semibold text-[#526072] truncate">{user.email}</div>
                )}
              </div>

              <div className="text-xs font-semibold text-[#526072]">
                {syncState === 'saving'
                  ? 'Saving your stars and high scores…'
                  : syncState === 'error'
                    ? errorMessage || 'Could not reach cloud save right now.'
                    : 'Your stars, poems, stickers, and high scores sync automatically across devices.'}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAction(onSyncNow)}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
                  Sync now
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    handleAction(async () => {
                      await onSignOut();
                      setOpen(false);
                    })
                  }
                  className="py-2 px-3 rounded-xl bg-[#FAF7F0] border border-[#E5DCCB] text-[#1E293B] hover:bg-[#F3EDE0] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <div className="font-display text-base font-bold text-[#1E293B]">
                  Save to the Cloud
                </div>
                <p className="mt-1 text-xs font-semibold text-[#526072] leading-relaxed">
                  Sign in with Google to keep your stars, stickers, poems, and high scores synced on every device. You can also keep playing as a guest.
                </p>
              </div>

              {errorMessage && (
                <p className="text-xs font-bold text-[#E11D48]">{errorMessage}</p>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  handleAction(async () => {
                    await onSignIn();
                    setOpen(false);
                  })
                }
                className="w-full py-2.5 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-display text-sm font-semibold btn-tactile btn-tactile-green inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                Sign in with Google
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
