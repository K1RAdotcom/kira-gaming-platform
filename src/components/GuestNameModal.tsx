import { X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface GuestNameModalProps {
  currentName: string;
  onSave: (name: string) => void;
  onClose: () => void;
}

export function GuestNameModal({ currentName, onSave, onClose }: GuestNameModalProps) {
  const [name, setName] = useState(currentName);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave(trimmed);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Set display name"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#262833] bg-[#0D0E12] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-extrabold text-white">Your Display Name</h2>
            <p className="mt-1 text-xs text-zinc-400">
              Shown alongside games you submit, reviews you publish, and comments in discussions.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-[#262833] bg-[#121318] p-1.5 text-zinc-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="guest-display-name" className="block text-xs font-medium text-zinc-400">
              Gamer Tag / Display Name
            </label>
            <input
              id="guest-display-name"
              type="text"
              required
              autoFocus
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. PixelNomad"
              className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#121318] px-3 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-[#FACC15] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#262833] bg-[#121318] px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-bold text-[#08080A] hover:bg-yellow-300"
            >
              Save Name
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
