import { ArrowBigUp, ChevronLeft, ChevronRight, Crown, Pause, Play } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Game } from '../types';
import { getGameTitleFontClass } from '../utils/gameTypography';
import { GameCover } from './GameCover';
import { StarRating } from './StarRating';

interface CoverflowStageProps {
  games: Game[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onVote: (gameId: string) => void;
  onSelectGame: (gameId: string) => void;
}

function wrapMod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export function CoverflowStage({
  games,
  loading = false,
  error = null,
  onRetry,
  onVote,
  onSelectGame,
}: CoverflowStageProps) {
  const showcaseGames = games;
  const count = showcaseGames.length;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );
  const [scrollPos, setScrollPos] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  const scrollPosRef = useRef(0);
  const targetPosRef = useRef<number | null>(null);
  const velocityRef = useRef(0);
  const dragStartXRef = useRef<number | null>(null);
  const dragLastXRef = useRef<number | null>(null);
  const dragLastTimeRef = useRef<number>(0);
  const dragStartPosRef = useRef(0);
  const didDragRef = useRef(false);

  // Measure full-bleed stage width continuously for sharp responsiveness across all screens
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const nextW = el.clientWidth || window.innerWidth || 1440;
      setStageWidth((prev) => (prev === nextW ? prev : nextW));
    };
    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Continuous, non-pausing smooth RAF rotation loop (never pauses on hover)
  useEffect(() => {
    if (count === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      let changed = false;

      if (dragStartXRef.current === null) {
        if (Math.abs(velocityRef.current) > 0.04) {
          scrollPosRef.current += velocityRef.current * dt;
          velocityRef.current *= Math.pow(0.06, dt);
          changed = true;
          if (Math.abs(velocityRef.current) <= 0.04) {
            velocityRef.current = 0;
            targetPosRef.current = Math.round(scrollPosRef.current);
          }
        } else if (targetPosRef.current !== null) {
          const diff = targetPosRef.current - scrollPosRef.current;
          if (Math.abs(diff) < 0.002) {
            scrollPosRef.current = targetPosRef.current;
            targetPosRef.current = null;
          } else {
            scrollPosRef.current += diff * (1 - Math.exp(-9.5 * dt));
          }
          changed = true;
        } else if (isAutoPlaying && !prefersReduced) {
          scrollPosRef.current += dt * 0.24;
          changed = true;
        }
      }

      if (changed) {
        // Keep floating-point position bounded without jarring jumps
        if (
          targetPosRef.current === null &&
          dragStartXRef.current === null &&
          Math.abs(scrollPosRef.current) > count * 50
        ) {
          scrollPosRef.current = wrapMod(scrollPosRef.current, count);
        }
        setScrollPos(scrollPosRef.current);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [count, isAutoPlaying]);

  const stepBy = useCallback(
    (delta: number) => {
      if (count === 0) return;
      velocityRef.current = 0;
      const base = targetPosRef.current !== null ? targetPosRef.current : scrollPosRef.current;
      targetPosRef.current = Math.round(base) + delta;
    },
    [count]
  );

  // Smooth touch + mouse pointer drag handlers with swipe inertia
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartXRef.current = e.clientX;
    dragLastXRef.current = e.clientX;
    dragLastTimeRef.current = performance.now();
    dragStartPosRef.current = scrollPosRef.current;
    targetPosRef.current = null;
    velocityRef.current = 0;
    didDragRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const dx = e.clientX - dragStartXRef.current;
    if (Math.abs(dx) > 6 && !didDragRef.current) {
      didDragRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore if pointer capture unavailable
      }
    }

    const sensitivity = stageWidth < 640 ? 140 : 210;
    const now = performance.now();
    const dt = Math.max(0.008, (now - dragLastTimeRef.current) / 1000);
    if (dragLastXRef.current !== null) {
      const stepDx = e.clientX - dragLastXRef.current;
      const instantVel = -stepDx / sensitivity / dt;
      velocityRef.current = velocityRef.current * 0.65 + instantVel * 0.35;
    }
    dragLastXRef.current = e.clientX;
    dragLastTimeRef.current = now;

    scrollPosRef.current = dragStartPosRef.current - dx / sensitivity;
    setScrollPos(scrollPosRef.current);
  };

  const handlePointerUp = (e?: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    if (e && didDragRef.current) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
    }
    dragStartXRef.current = null;
    dragLastXRef.current = null;
    if (didDragRef.current) {
      velocityRef.current = Math.max(-7, Math.min(7, velocityRef.current));
      if (Math.abs(velocityRef.current) < 0.45) {
        velocityRef.current = 0;
        targetPosRef.current = Math.round(scrollPosRef.current);
      }
    }
  };

  if (count === 0) {
    if (loading) {
      return (
        <section aria-label="Featured Games Deck" className="relative w-full py-7 sm:py-10">
          <div className="mx-auto max-w-2xl px-4 text-center">
            <p className="font-stats text-xs font-bold tracking-[0.16em] text-[#FACC15]">
              Featured Deck
            </p>
            <h2 className="mt-1.5 font-hero text-lg font-extrabold tracking-[-0.02em] text-white sm:text-3xl">
              Interactive Arcade Showcase
            </h2>
          </div>
          <div className="mx-auto mt-6 flex max-w-4xl items-center justify-center gap-4 px-4">
            <div className="hidden h-56 w-44 animate-pulse rounded-2xl border border-[#262833] bg-[#121318] sm:block" />
            <div className="h-64 w-52 animate-pulse rounded-2xl border border-[#262833] bg-[#161821]" />
            <div className="hidden h-56 w-44 animate-pulse rounded-2xl border border-[#262833] bg-[#121318] sm:block" />
          </div>
        </section>
      );
    }

    if (error) {
      return (
        <section aria-label="Featured Games Deck" className="relative w-full py-7 sm:py-10">
          <div className="mx-auto max-w-2xl px-4 text-center">
            <p className="font-stats text-xs font-bold tracking-[0.16em] text-[#FACC15]">
              Featured Deck
            </p>
            <h2 className="mt-1.5 font-hero text-lg font-extrabold tracking-[-0.02em] text-white sm:text-3xl">
              Interactive Arcade Showcase
            </h2>
            <div className="mt-5 rounded-xl border border-[#262833] bg-[#101116] px-6 py-8">
              <p className="text-sm text-zinc-300">
                Unable to load featured games right now.
              </p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="font-nav mt-4 inline-flex items-center justify-center rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#FB2C56]"
                >
                  Try Again
                </button>
              )}
            </div>
          </div>
        </section>
      );
    }

    return null;
  }

  // Bounded circular-arc 3D geometry that scales seamlessly from 320px phones to 2560px+ screens
  const isSmallMobile = stageWidth < 480;
  const isMobile = stageWidth < 640;
  const isTablet = stageWidth >= 640 && stageWidth < 1024;

  const cardWidth = isSmallMobile
    ? Math.max(142, Math.min(176, stageWidth * 0.40))
    : isMobile
      ? Math.max(166, Math.min(198, stageWidth * 0.34))
      : isTablet
        ? Math.max(185, Math.min(220, stageWidth * 0.23))
        : Math.max(208, Math.min(268, stageWidth * 0.165));

  const cardHeight = Math.round(cardWidth * 1.3);

  // Circular arc radius & camera perspective scale proportionally with stageWidth
  // so outer cards never vanish mid-screen and never overshoot the camera plane
  const arcRadius = Math.max(430, stageWidth * (isMobile ? 0.92 : 0.76));
  const perspective = Math.round(arcRadius * 0.98);
  const centerDepth = isMobile ? 95 : isTablet ? 120 : 145;
  const slotPitch = cardWidth * (isMobile ? 1.07 : 1.08);
  const angleStep = slotPitch / arcRadius;

  // Compute enough cards on each side so cards smoothly exit past the viewport edges
  const maxArcAngle = 1.08; // ~62 degrees max sweep on either side
  const slotsNeededForWidth = Math.ceil((stageWidth * 0.64) / slotPitch) + 1;
  const maxVisibleOffset = Math.min(
    Math.max(2.6, count / 2 - 0.15),
    Math.min(maxArcAngle / angleStep, slotsNeededForWidth)
  );

  // Generous vertical clearance so rotated outer cards never clip top or bottom
  const maxSweepZ = arcRadius * (1 - Math.cos(Math.min(maxArcAngle, maxVisibleOffset * angleStep))) - centerDepth;
  const maxEdgeScale = perspective / Math.max(perspective * 0.55, perspective - Math.max(0, maxSweepZ));
  const stageHeight = Math.round(cardHeight * Math.min(1.48, maxEdgeScale + 0.14));

  const centeredIdx = wrapMod(Math.round(scrollPos), count);
  const centeredGame = showcaseGames[centeredIdx] ?? showcaseGames[0];
  const centeredRank = centeredIdx + 1;
  const centeredTitleFont = getGameTitleFontClass(centeredGame.id, centeredGame.title);

  return (
    <section
      aria-label="Featured Games Deck"
      className="relative w-full py-7 sm:py-10"
      onMouseLeave={() => handlePointerUp()}
    >
      {/* Centered Header sitting inside the concave arc's focal bowl */}
      <div className="mx-auto max-w-2xl px-4 text-center">
        <p className="font-stats text-xs font-bold tracking-[0.16em] text-[#FACC15]">
          Featured Deck · {count} Live Titles
        </p>
        <h2 className="mt-1.5 font-hero text-lg font-extrabold tracking-[-0.02em] text-white sm:text-3xl">
          Interactive Arcade Showcase
        </h2>
      </div>

      {/* Full-Bleed Rotating 3D Cylindrical Arc (overflow-x-clip prevents edge wrap without clipping top/bottom) */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative mt-3 flex w-full cursor-grab touch-pan-y items-center justify-center overflow-x-clip overflow-y-visible select-none active:cursor-grabbing"
        style={{
          height: `${stageHeight}px`,
          perspective: `${perspective}px`,
        }}
      >
        {/* Subtle ambient center glow matching dark curved theater backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_50%,rgba(225,29,72,0.12)_0%,rgba(250,204,21,0.05)_38%,transparent_75%)]"
        />

        {showcaseGames.map((game, idx) => {
          let d = idx - wrapMod(scrollPos, count);
          if (d > count / 2) d -= count;
          if (d < -count / 2) d += count;

          const absD = Math.abs(d);
          if (absD > maxVisibleOffset) return null;

          // True circular arc: cards glide & rotate seamlessly around the curve
          const theta = d * angleStep;
          const tx = arcRadius * Math.sin(theta);
          const tz = arcRadius * (1 - Math.cos(theta)) - centerDepth;
          const rotateY = -(theta * 180) / Math.PI;

          // Only fade at the extreme off-screen back edge so cards never vanish inside the viewport
          const fadeStart = maxVisibleOffset - 0.35;
          const opacity = absD > fadeStart ? Math.max(0, (maxVisibleOffset - absD) / 0.35) : 1;
          const zIndex = Math.round(20 + absD * 15);
          const isFocus = absD < 0.45;
          const rank = idx + 1;
          const titleFontClass = getGameTitleFontClass(game.id, game.title);

          return (
            <div
              key={game.id}
              onClick={() => {
                if (didDragRef.current) return;
                onSelectGame(game.id);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectGame(game.id);
                }
              }}
              aria-label={`Inspect ${game.title}`}
              className={`group absolute overflow-hidden rounded-2xl border bg-[#0E0F14] shadow-[0_24px_48px_-12px_rgba(0,0,0,0.95)] ${
                isFocus
                  ? 'border-[#FACC15]/85 ring-1 ring-[#FACC15]/30'
                  : 'border-white/15 hover:border-white/70'
              }`}
              style={{
                width: `${cardWidth}px`,
                height: `${cardHeight}px`,
                transform: `translate3d(${tx}px, 0px, ${tz}px) rotateY(${rotateY}deg)`,
                transformStyle: 'preserve-3d',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                opacity,
                zIndex,
                willChange: 'transform, opacity',
              }}
            >
              <GameCover
                title={game.title}
                genre={game.genre}
                coverImage={game.coverImage}
                hideScrim
                className="h-full w-full"
              />

              {/* Subtle bottom gradient for clean expressive game title */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#08080A]/92 via-[#08080A]/45 to-transparent"
              />

              {/* Compact Rank Tag */}
              <div
                className={`absolute left-2.5 top-2.5 sm:left-3 sm:top-3 inline-flex items-center gap-1 rounded px-1.5 sm:px-2 py-0.5 font-stats text-[10px] font-bold tracking-wider shadow-sm ${
                  rank === 1
                    ? 'bg-[#FACC15] text-[#08080A]'
                    : rank === 2
                      ? 'bg-white text-[#08080A]'
                      : rank === 3
                        ? 'bg-[#E11D48] text-white'
                        : 'border border-white/20 bg-[#08080A]/80 text-zinc-100'
                }`}
              >
                {rank === 1 && <Crown className="h-3 w-3" />}
                <span>#{String(rank).padStart(2, '0')}</span>
              </div>

              {/* Unified Expressive Game Title cleanly placed at the bottom */}
              <div className="absolute inset-x-0 bottom-0 px-3 pb-3 pt-5 sm:px-3.5 sm:pb-3.5 sm:pt-6">
                <h3
                  className={`truncate text-xs leading-tight text-white transition-colors group-hover:text-[#FACC15] sm:text-sm ${titleFontClass}`}
                >
                  {game.title}
                </h3>
              </div>
            </div>
          );
        })}
      </div>

      {/* Centered Spotlight Readout & Casual Controls below the arc */}
      <div className="mx-auto mt-3 flex max-w-xl flex-col items-center px-4 text-center">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-stats text-xs font-semibold tracking-wider text-zinc-400">
          <span className="font-bold text-[#FACC15]">RANK #{String(centeredRank).padStart(2, '0')}</span>
          <span className="text-zinc-600">·</span>
          <span className={`text-sm text-white normal-case ${centeredTitleFont}`}>{centeredGame.title}</span>
          <span className="hidden sm:inline text-zinc-600">·</span>
          <span className="hidden sm:inline">{centeredGame.platform}</span>
          <span className="text-zinc-600">·</span>
          <StarRating value={centeredGame.averageRating} count={centeredGame.ratingCount} size="sm" />
        </div>

        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-400 sm:text-sm">
          {centeredGame.summary}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => stepBy(-1)}
            aria-label="Previous game"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#262833] bg-[#121318] text-zinc-300 transition-colors hover:border-white hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onSelectGame(centeredGame.id)}
            className="font-nav rounded-md bg-white px-2.5 py-1.5 sm:px-3 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#08080A] whitespace-nowrap transition-colors hover:bg-[#FACC15]"
          >
            Inspect & Review
          </button>

          <button
            type="button"
            onClick={() => onVote(centeredGame.id)}
            aria-pressed={centeredGame.viewerHasVoted}
            className={`font-stats inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-bold tracking-wider whitespace-nowrap transition-colors ${
              centeredGame.viewerHasVoted
                ? 'border-[#E11D48] bg-[#E11D48] text-white'
                : 'border-[#262833] bg-[#121318] text-white hover:border-[#E11D48]'
            }`}
          >
            <ArrowBigUp className={`h-3.5 w-3.5 ${centeredGame.viewerHasVoted ? 'fill-white' : ''}`} />
            <span>{centeredGame.totalVotes} VOTES</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAutoPlaying((p) => !p)}
            aria-label={isAutoPlaying ? 'Pause showcase drift' : 'Resume showcase drift'}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#262833] bg-[#121318] text-zinc-300 transition-colors hover:border-[#FACC15] hover:text-[#FACC15]"
          >
            {isAutoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => stepBy(1)}
            aria-label="Next game"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#262833] bg-[#121318] text-zinc-300 transition-colors hover:border-white hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
