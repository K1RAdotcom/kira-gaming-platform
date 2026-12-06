import { Star } from 'lucide-react';
import { useState } from 'react';

interface StarRatingProps {
  value: number;
  count?: number;
  interactive?: boolean;
  size?: 'sm' | 'md' | 'lg';
  onRate?: (stars: number) => void;
  showValue?: boolean;
}

export function StarRating({
  value,
  count,
  interactive = false,
  size = 'sm',
  onRate,
  showValue = true,
}: StarRatingProps) {
  const [hoverVal, setHoverVal] = useState<number | null>(null);
  const displayVal = hoverVal ?? value;

  const iconClass =
    size === 'lg' ? 'h-5 w-5' : size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <div className="inline-flex items-center gap-1.5">
      <div
        className="inline-flex items-center gap-0.5"
        onMouseLeave={() => interactive && setHoverVal(null)}
        role={interactive ? 'radiogroup' : undefined}
        aria-label={interactive ? 'Rate this game from 1 to 5 stars' : `Rated ${value.toFixed(1)} out of 5`}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = displayVal >= star - 0.25;
          if (!interactive) {
            return (
              <Star
                key={star}
                className={`${iconClass} ${
                  filled ? 'fill-[#FACC15] text-[#FACC15]' : 'fill-transparent text-zinc-600'
                }`}
              />
            );
          }

          return (
            <button
              key={star}
              type="button"
              onMouseEnter={() => setHoverVal(star)}
              onClick={() => onRate?.(star)}
              aria-label={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
              className="rounded p-0.5 transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-[#FACC15]"
            >
              <Star
                className={`${iconClass} transition-colors duration-150 ${
                  filled ? 'fill-[#FACC15] text-[#FACC15]' : 'fill-transparent text-zinc-600 hover:text-[#FACC15]/70'
                }`}
              />
            </button>
          );
        })}
      </div>

      {showValue && (
        <span className="font-mono text-xs font-medium text-zinc-300 tabular-nums">
          {value > 0 ? value.toFixed(1) : '—'}
          {typeof count === 'number' && (
            <span className="ml-1 text-zinc-500">({count})</span>
          )}
        </span>
      )}
    </div>
  );
}
