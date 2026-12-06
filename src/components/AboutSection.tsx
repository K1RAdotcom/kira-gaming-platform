import { ArrowRight } from 'lucide-react';
import aboutHorizonImg from '../assets/images/game_cyber_odyssey_1796467236300.jpg';

interface AboutSectionProps {
  onOpenSubmit: () => void;
  onExploreGames: () => void;
}

export function AboutSection({ onOpenSubmit, onExploreGames }: AboutSectionProps) {
  return (
    <section
      aria-labelledby="about-heading"
      className="mx-auto w-full max-w-7xl px-4 pb-14 pt-4 sm:px-6 lg:px-8"
    >
      <div className="relative overflow-hidden rounded-2xl border border-[#262833] bg-[#08090D] shadow-2xl">
        {/* Outer Cabin Frame Spacing: Sleek rectangular frame across all breakpoints */}
        <div className="px-2.5 pt-2.5 sm:px-4 sm:pt-4 lg:px-5 lg:pt-5">
          {/* Wide Rectangular Rounded Viewport Window */}
          <div className="relative overflow-hidden rounded-2xl border-[3px] border-[#3E4357] bg-[#0B0C10] shadow-[inset_0_0_48px_rgba(0,0,0,0.65)] sm:rounded-[28px] sm:border-[4px] lg:rounded-[34px]">
            {/* Horizon Artwork Masked Cleanly Inside the Rectangular Window */}
            <img
              src={aboutHorizonImg}
              alt="k1ra.exe arcade crimson and gold citadel horizon"
              className="absolute inset-0 h-full w-full object-cover object-[62%_center] sm:object-center"
            />

            {/* Balanced Radial + Vertical Scrim for Crisp Text Contrast */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_78%_70%_at_50%_48%,rgba(8,8,10,0.62)_0%,rgba(8,8,10,0.84)_100%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 shadow-[inset_0_0_52px_rgba(8,8,10,0.75)]"
            />

            {/* Centered About Content */}
            <div className="relative z-10 mx-auto flex min-h-[340px] w-full max-w-3xl flex-col items-center justify-center px-5 py-7 text-center sm:min-h-[380px] sm:px-10 sm:py-9 lg:min-h-[410px] lg:py-10">
              {/* Yellow Eyebrow Badge */}
              <div className="inline-flex items-center rounded-lg border border-white/20 bg-[#08080A]/75 px-3 py-1 font-stats text-[11px] font-bold tracking-[0.16em] text-[#FACC15] backdrop-blur-md">
                WELCOME TO MY ARCADE!
              </div>

              {/* Orbitron Centered Heading */}
              <h2
                id="about-heading"
                className="mt-4 font-hero text-2xl font-black tracking-[-0.02em] text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)] sm:text-4xl"
              >
                About My <span className="text-[#E11D48]">Arcade</span>
              </h2>

              {/* User's Exact About Content in Space Grotesk */}
              <div className="mt-4 space-y-3 font-sans text-xs leading-relaxed text-zinc-100/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] sm:mt-5 sm:space-y-3.5 sm:text-sm">
                <p>
                  This is my little corner of the gaming world. Every game you find here is a game I
                  love, play, and genuinely enjoy. And I believe there are other people out there who
                  might enjoy them too!
                </p>
                <p>
                  Feel free to vote for the games you love or downvote the ones you don&apos;t. Leave
                  comments, share your thoughts, and engage with other gamers. Tell us what you love
                  about a game, what you don&apos;t, or simply share your experience.
                </p>
                <p>
                  And you&apos;re not just here to play along. You&apos;re welcome to add your own
                  games, share what you enjoy, and let others discover them too.
                </p>
              </div>

              {/* Bottom Frosted-Glass Action Bar */}
              <div className="mt-6 flex w-full max-w-md flex-col items-center justify-between gap-2.5 rounded-2xl border border-white/20 bg-[#08080A]/60 p-2.5 backdrop-blur-md sm:mt-7 sm:max-w-lg sm:flex-row sm:rounded-full sm:py-1.5 sm:pl-4 sm:pr-1.5">
                <span className="font-stats text-xs font-bold tracking-[0.14em] text-[#FACC15]">
                  Welcome to the arcade!
                </span>

                <div className="flex w-full items-center justify-center gap-1.5 sm:w-auto sm:justify-end">
                  <button
                    type="button"
                    onClick={onExploreGames}
                    className="font-nav inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#08080A] whitespace-nowrap transition-colors hover:bg-[#FACC15]"
                  >
                    <span>All Games</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenSubmit}
                    className="font-nav inline-flex items-center rounded-full bg-[#E11D48] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white whitespace-nowrap transition-colors hover:bg-[#FB2C56]"
                  >
                    <span>Submit</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Lower Brushed Metallic Sill + Crimson Side Bolsters */}
        <div className="relative mt-2.5 flex h-9 items-center justify-center border-t-2 border-[#303444] bg-gradient-to-b from-[#171923] via-[#0E1016] to-[#08080A] px-4 sm:mt-3.5 sm:h-12">
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-white/15" />
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -top-4 left-0 h-10 w-12 rounded-tr-3xl border-r border-t border-[#E11D48]/40 bg-gradient-to-tr from-[#1B0B10] to-[#2B0E17]"
          />
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -top-4 right-0 h-10 w-12 rounded-tl-3xl border-l border-t border-[#E11D48]/40 bg-gradient-to-tl from-[#1B0B10] to-[#2B0E17]"
          />
          <span className="relative z-10 font-stats text-[10px] font-bold tracking-[0.2em] text-zinc-400">
            K1RA.EXE ARCADE · PLAYER LOUNGE
          </span>
        </div>
      </div>
    </section>
  );
}
