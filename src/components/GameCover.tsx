import { useState } from 'react';

interface GameCoverProps {
  title: string;
  genre: string;
  coverImage?: string;
  className?: string;
  compact?: boolean;
  hideScrim?: boolean;
}

const ACCENT_PATTERNS = [
  { bg: 'from-[#171820] via-[#0D0E12] to-[#1D0B10]', stripe: '#E11D48', mark: '#FACC15' },
  { bg: 'from-[#14151B] via-[#0A0A0D] to-[#19150B]', stripe: '#FACC15', mark: '#E11D48' },
  { bg: 'from-[#181922] via-[#0E0F14] to-[#1A1A20]', stripe: '#FAFAFA', mark: '#E11D48' },
];

function getInitials(title: string): string {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'AV';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function GameCover({
  title,
  genre,
  coverImage,
  className = '',
  compact = false,
  hideScrim = false,
}: GameCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const hash = title.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const palette = ACCENT_PATTERNS[hash % ACCENT_PATTERNS.length];

  if (coverImage && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#121318] ${className}`}>
        <img
          src={coverImage}
          alt={`${title} cover art`}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.04]"
        />
        {!hideScrim && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08080A]/75 via-transparent to-transparent"
          />
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-gradient-to-br ${palette.bg} ${
        compact ? 'p-3' : 'p-5'
      } ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 320 240"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
      >
        <defs>
          <pattern id={`grid-${hash}`} width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#FAFAFA" strokeWidth="0.6" strokeOpacity="0.35" />
          </pattern>
        </defs>
        <rect width="320" height="240" fill={`url(#grid-${hash})`} />
        <circle cx="265" cy="48" r="54" fill="none" stroke={palette.mark} strokeWidth="2" />
        <path d="M 0 205 L 135 205 L 165 175 L 320 175" fill="none" stroke={palette.stripe} strokeWidth="3" />
      </svg>

      <div className="relative z-10 flex items-center justify-between">
        <span className="font-mono text-[11px] font-semibold tracking-wider text-zinc-400">
          {genre.split('·')[0].trim()}
        </span>
        <span
          aria-hidden="true"
          className="h-2 w-6"
          style={{ backgroundColor: palette.stripe }}
        />
      </div>

      <div className="relative z-10">
        <div
          className={`font-display font-extrabold tracking-tight text-white ${
            compact ? 'text-xl' : 'text-3xl sm:text-4xl'
          }`}
        >
          {getInitials(title)}
        </div>
        {!compact && (
          <div className="mt-1 truncate text-xs font-medium text-zinc-400">{title}</div>
        )}
      </div>
    </div>
  );
}
