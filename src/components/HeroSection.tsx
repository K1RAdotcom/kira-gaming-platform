import { ArrowRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useRef, useState } from 'react';

interface HeroSectionProps {
  totalGames: number;
  totalVotes: number;
  totalReviews: number;
  onJumpToRankings: () => void;
  onOpenSubmit: () => void;
}

export function HeroSection({
  totalGames,
  totalVotes,
  totalReviews,
  onJumpToRankings,
  onOpenSubmit,
}: HeroSectionProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) {
      videoRef.current.muted = next;
    }
  };

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play();
      setPaused(false);
    } else {
      el.pause();
      setPaused(true);
    }
  };

  return (
    <section className="relative overflow-hidden rounded-2xl border border-[#262833] bg-[#0B0C10]">
      <div className="relative min-h-[300px] w-full sm:min-h-[360px] lg:min-h-[400px]">
        {!videoError ? (
          <video
            ref={videoRef}
            src="/assets/aistudio/b195f599ae0f6b3880d1204183101bcd_720w_d680a6da.mp4"
            poster="/src/assets/images/hero_arcade_vault_1796467235546.jpg"
            autoPlay
            loop
            muted={muted}
            playsInline
            onError={() => setVideoError(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <img
            src="/src/assets/images/hero_arcade_vault_1796467235546.jpg"
            alt="k1ra.exe arcade gaming setup"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}

        {/* Scrims for legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08080A] via-[#08080A]/45 to-[#08080A]/30"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#08080A]/85 via-[#08080A]/35 to-transparent"
        />

        {/* Overlay Content */}
        <div className="relative z-10 flex min-h-[300px] flex-col justify-between p-5 sm:min-h-[360px] sm:p-7 lg:min-h-[400px] lg:p-8">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <span className="font-stats text-xs font-bold tracking-[0.12em] text-zinc-200">
              {totalGames} Games · {totalVotes} Votes · {totalReviews} Reviews
            </span>

            {!videoError && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={paused ? 'Play header video' : 'Pause header video'}
                  className="font-nav inline-flex items-center gap-1 rounded-md border border-white/20 bg-[#08080A]/75 px-2 py-1 text-xs font-bold text-white backdrop-blur-sm transition-colors hover:border-[#FACC15] hover:text-[#FACC15]"
                >
                  {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                  <span>{paused ? 'Play' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Unmute header video' : 'Mute header video'}
                  className="font-nav inline-flex items-center gap-1 rounded-md border border-white/20 bg-[#08080A]/75 px-2 py-1 text-xs font-bold text-white backdrop-blur-sm transition-colors hover:border-[#FACC15] hover:text-[#FACC15]"
                >
                  {muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3 text-[#FACC15]" />}
                  <span>{muted ? 'Sound Off' : 'Sound On'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Bottom Headline & CTAs */}
          <div className="mt-8 max-w-2xl">
            <h1 className="font-hero text-2xl font-black leading-[1.02] tracking-[-0.02em] text-white text-balance sm:text-5xl">
              k1ra.exe <span className="text-[#E11D48]">arcade</span>
            </h1>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 sm:mt-3">
              <button
                type="button"
                onClick={onOpenSubmit}
                className="font-nav inline-flex items-center gap-1 rounded-md bg-[#E11D48] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#FB2C56] sm:px-3 sm:py-1.5 sm:text-xs"
              >
                Submit a Game
              </button>
              <button
                type="button"
                onClick={onJumpToRankings}
                className="font-nav inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#08080A] whitespace-nowrap shrink-0 transition-colors hover:bg-[#FACC15] sm:px-3 sm:py-1.5 sm:text-xs"
              >
                <span>Open Rankings</span>
                <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
