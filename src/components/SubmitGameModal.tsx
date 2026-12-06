import { Lock, LogIn, Unlock, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CuratorStatus, Game, GameSourceType } from '../types';
import {
  claimCuratorPasscodeApi,
  createGameApi,
  fetchCuratorStatus,
  verifyCuratorPasscodeApi,
} from '../utils/guest';

interface SubmitGameModalProps {
  displayName: string;
  curatorToken: string | null;
  isSignedIn: boolean;
  isOwner: boolean;
  onSignIn: () => Promise<string | null>;
  getFreshToken: () => Promise<string | null>;
  onSetCuratorToken: (token: string | null) => void;
  onUpdateDisplayName: (name: string) => void;
  onGameCreated: (game: Game) => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
  onClose: () => void;
}

export function SubmitGameModal({
  displayName,
  curatorToken,
  isSignedIn,
  isOwner,
  onSignIn,
  getFreshToken,
  onSetCuratorToken,
  onUpdateDisplayName,
  onGameCreated,
  onNotify,
  onClose,
}: SubmitGameModalProps) {
  const hasCuratorAccess = isOwner || Boolean(curatorToken);

  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('Action RPG');
  const [platform, setPlatform] = useState('PC · PS5');
  const [releaseYear, setReleaseYear] = useState(String(new Date().getFullYear()));
  const [summary, setSummary] = useState('');
  const [curatorNote, setCuratorNote] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [submittedBy, setSubmittedBy] = useState(displayName);
  const [sourceType, setSourceType] = useState<GameSourceType>(hasCuratorAccess ? 'curator' : 'community');

  const [curatorStatus, setCuratorStatus] = useState<CuratorStatus | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSubmittedBy((prev) => prev || displayName);
  }, [displayName]);

  useEffect(() => {
    let active = true;
    if (!isSignedIn) {
      setCuratorStatus(null);
      return;
    }
    getFreshToken()
      .then((token) => {
        if (!token || !active) return null;
        return fetchCuratorStatus(token);
      })
      .then((status) => {
        if (active && status) setCuratorStatus(status);
      })
      .catch(() => {
        if (active) setCuratorStatus(null);
      });
    return () => {
      active = false;
    };
  }, [isSignedIn, getFreshToken]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const needsFirstRunClaim = Boolean(
    curatorStatus && !curatorStatus.envConfigured && !curatorStatus.claimed
  );

  const handleCuratorAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    let token = await getFreshToken();
    if (!token) {
      token = await onSignIn();
      if (!token) return;
    }
    if (passcodeInput.trim().length < 4) {
      onNotify('Passcode must be at least 4 characters.', 'error');
      return;
    }
    setUnlocking(true);
    try {
      const nextCuratorToken = needsFirstRunClaim
        ? await claimCuratorPasscodeApi(passcodeInput.trim(), token)
        : await verifyCuratorPasscodeApi(passcodeInput.trim(), token);
      onSetCuratorToken(nextCuratorToken);
      setCuratorStatus((prev) => (prev ? { ...prev, claimed: true } : prev));
      setPasscodeInput('');
      onNotify('Curator mode unlocked for this session');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to verify passcode', 'error');
    } finally {
      setUnlocking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let token = await getFreshToken();
    if (!token) {
      token = await onSignIn();
      if (!token) return;
    }

    const author = submittedBy.trim() || 'Player';

    if (sourceType === 'curator' && !hasCuratorAccess) {
      onNotify('Unlock Curator mode first or switch to Community Submission.', 'error');
      return;
    }
    if (title.trim().length < 2 || summary.trim().length < 10) {
      onNotify('Please enter a game title and at least a short 10-character summary.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (sourceType === 'community' && submittedBy.trim()) {
        onUpdateDisplayName(author);
      }
      const created = await createGameApi(
        {
          title: title.trim(),
          genre: genre.trim(),
          platform: platform.trim(),
          releaseYear: Number(releaseYear) || new Date().getFullYear(),
          summary: summary.trim(),
          curatorNote: curatorNote.trim(),
          coverImage: coverImage.trim(),
          sourceType,
          submittedBy: author,
        },
        token,
        curatorToken
      );
      onGameCreated(created);
      onNotify(`${created.title} added to k1ra.exe arcade`);
      onClose();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to submit game', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Submit a game"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#262833] bg-[#0D0E12] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#262833] pb-4">
          <div>
            <h2 className="font-hero text-xl font-extrabold text-white">Submit a Game</h2>
            <p className="mt-1 text-xs text-zinc-400">
              Share a game with the community so everyone can vote, rate, review, and discuss it.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close submission modal"
            className="rounded-lg border border-[#262833] bg-[#121318] p-1.5 text-zinc-400 hover:border-zinc-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!isSignedIn && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FACC15]/40 bg-[#16140C] p-3.5">
            <span className="text-xs font-medium text-zinc-200">
              Sign in with Google to publish games to the arcade.
            </span>
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="font-nav inline-flex items-center gap-1.5 rounded-md bg-[#FACC15] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#08080A] transition-colors hover:bg-yellow-300"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign in with Google</span>
            </button>
          </div>
        )}

        {/* Collection Target Switch */}
        <div className="mt-5">
          <div className="text-xs font-medium text-zinc-400">Publish Destination</div>
          <div className="mt-2 grid grid-cols-2 gap-1.5 sm:gap-2 rounded-lg border border-[#262833] bg-[#121318] p-1">
            <button
              type="button"
              onClick={() => setSourceType('community')}
              className={`rounded-md px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold transition-colors ${
                sourceType === 'community'
                  ? 'bg-white text-[#08080A]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Community
            </button>
            <button
              type="button"
              onClick={() => setSourceType('curator')}
              className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 rounded-md px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold transition-colors ${
                sourceType === 'curator'
                  ? 'bg-[#FACC15] text-[#08080A]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {hasCuratorAccess ? <Unlock className="h-3.5 w-3.5 shrink-0" /> : <Lock className="h-3.5 w-3.5 shrink-0" />}
              <span className="truncate">My Picks</span>
            </button>
          </div>
        </div>

        {/* Curator Passcode Gate if Curator selected and not unlocked */}
        {sourceType === 'curator' && !hasCuratorAccess && isSignedIn && (
          <form
            onSubmit={handleCuratorAuth}
            className="mt-4 rounded-xl border border-[#FACC15]/40 bg-[#16140C] p-4"
          >
            <div className="text-xs font-bold text-[#FACC15]">
              {needsFirstRunClaim
                ? 'First-Run Owner Setup: Claim Your Curator Passcode'
                : 'Unlock Curator Mode'}
            </div>
            <p className="mt-1 text-xs text-zinc-300">
              {needsFirstRunClaim
                ? 'Set a passcode (min 4 characters) to publish directly to My Picks. Once claimed, only this passcode can unlock Curator mode.'
                : 'Enter your site owner passcode to publish directly to My Picks.'}
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="password"
                required
                minLength={4}
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder={needsFirstRunClaim ? 'Create curator passcode' : 'Enter curator passcode'}
                className="flex-1 rounded-lg border border-[#262833] bg-[#08080A] px-3 py-2 text-sm text-white placeholder-zinc-600 focus:border-[#FACC15] focus:outline-none"
              />
              <button
                type="submit"
                disabled={unlocking}
                className="rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-bold text-[#08080A] whitespace-nowrap hover:bg-yellow-300 disabled:opacity-50"
              >
                {unlocking ? 'Checking...' : needsFirstRunClaim ? 'Claim & Unlock' : 'Unlock'}
              </button>
            </div>
          </form>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-zinc-400">Game Title *</label>
              <input
                type="text"
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Hollow Knight: Silksong"
                className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#121318] px-3 py-2 text-sm text-white placeholder-zinc-600 focus:border-[#E11D48] focus:outline-none"
              />
            </div>

            {sourceType === 'community' ? (
              <div>
                <label className="block text-xs font-medium text-zinc-400">Your Display Name *</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={submittedBy}
                  onChange={(e) => setSubmittedBy(e.target.value)}
                  placeholder="Your handle"
                  className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#121318] px-3 py-2 text-sm text-white placeholder-zinc-600 focus:border-[#E11D48] focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-zinc-400">Publisher</label>
                <input
                  type="text"
                  disabled
                  value="k1ra.exe"
                  className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#121318]/60 px-3 py-2 text-sm text-zinc-400"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400">Genre *</label>
              <input
                type="text"
                required
                maxLength={48}
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                placeholder="Action RPG"
                className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#121318] px-3 py-2 text-sm text-white focus:border-[#E11D48] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400">Platform(s) *</label>
              <input
                type="text"
                required
                maxLength={64}
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                placeholder="PC · PS5"
                className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#121318] px-3 py-2 text-sm text-white focus:border-[#E11D48] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400">Release Year *</label>
              <input
                type="number"
                required
                min={1972}
                max={new Date().getFullYear() + 2}
                value={releaseYear}
                onChange={(e) => setReleaseYear(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#121318] px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-[#E11D48] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400">Game Summary *</label>
            <textarea
              rows={3}
              required
              maxLength={600}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Describe the core gameplay, setting, and what makes it stand out..."
              className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#121318] px-3 py-2 text-sm text-white placeholder-zinc-600 focus:border-[#E11D48] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400">
              {sourceType === 'curator' ? 'Personal Curator Note' : 'Why You Recommend It (optional)'}
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={curatorNote}
              onChange={(e) => setCuratorNote(e.target.value)}
              placeholder="Add a personal highlight or memorable moment..."
              className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#121318] px-3 py-2 text-sm text-white placeholder-zinc-600 focus:border-[#E11D48] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400">
              Cover Image URL (optional — custom artwork card generated if blank)
            </label>
            <input
              type="url"
              maxLength={500}
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="https://..."
              className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#121318] px-3 py-2 text-sm text-white placeholder-zinc-600 focus:border-[#E11D48] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#262833] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#262833] bg-[#121318] px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || (isSignedIn && sourceType === 'curator' && !hasCuratorAccess)}
              className="rounded-lg bg-[#E11D48] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#FB2C56] disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish Game'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
