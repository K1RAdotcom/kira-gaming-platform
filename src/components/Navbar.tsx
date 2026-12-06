import {
  Crown,
  Flame,
  Gamepad2,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  Newspaper,
  Plus,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Game } from '../types';
import { GameCover } from './GameCover';

export type ActiveSection = 'home' | 'all-games' | 'rankings' | 'news';

interface NavbarProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  topGames: Game[];
  displayName: string;
  userEmail: string | null;
  isSignedIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onEditDisplayName: () => void;
  onInspectGame: (gameId: string) => void;
  onOpenSubmit: () => void;
}

export function Navbar({
  activeSection,
  onSelectSection,
  topGames,
  displayName,
  userEmail,
  isSignedIn,
  onSignIn,
  onSignOut,
  onEditDisplayName,
  onInspectGame,
  onOpenSubmit,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navItems: {
    id: ActiveSection;
    label: string;
    subtitle: string;
    icon: typeof Home;
  }[] = [
    {
      id: 'home',
      label: 'Home',
      subtitle: 'Live video stage & featured 3D deck',
      icon: Home,
    },
    {
      id: 'all-games',
      label: 'All Games',
      subtitle: 'Full library, filters & submissions',
      icon: LayoutGrid,
    },
    {
      id: 'rankings',
      label: 'Rankings',
      subtitle: 'Live vote-sorted leaderboard',
      icon: Trophy,
    },
    {
      id: 'news',
      label: 'Gaming News',
      subtitle: 'Live industry RSS dispatches',
      icon: Newspaper,
    },
  ];

  const handleNavigate = (section: ActiveSection) => {
    onSelectSection(section);
    setMenuOpen(false);
  };

  const quickLaunch = topGames.slice(0, 3);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#1F212B] bg-[#08080A]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-8">
          {/* Left Zone: Burger Menu Button + Brand Wordmark */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3.5">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              className="inline-flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg border border-[#262833] bg-[#121318] text-white transition-colors hover:border-[#E11D48] hover:text-[#FACC15] focus-visible:outline-2 focus-visible:outline-[#E11D48]"
            >
              <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                handleNavigate('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex min-w-0 items-center gap-2 font-hero text-[13px] min-[380px]:text-sm sm:text-lg font-extrabold tracking-[-0.02em] text-white whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#E11D48]"
            >
              <span className="hidden sm:flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#E11D48] text-white">
                <Gamepad2 className="h-4 w-4" />
              </span>
              <span className="truncate">
                k1ra.exe <span className="text-[#E11D48]">arcade</span>
              </span>
            </a>
          </div>

          {/* Center Zone: Current Section Indicator */}
          <div className="hidden md:flex items-center gap-2 font-nav text-sm font-bold uppercase tracking-widest text-zinc-400">
            <span>
              {navItems.find((n) => n.id === activeSection)?.label ?? 'Home'}
            </span>
          </div>

          {/* Right Zone: Auth / Player Handle + Compact Submit CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isSignedIn ? (
              <button
                type="button"
                onClick={onEditDisplayName}
                className="font-nav hidden sm:inline-flex items-center gap-1.5 rounded-md border border-[#262833] bg-[#121318] px-2.5 py-1.5 text-xs font-bold tracking-wide text-zinc-200 whitespace-nowrap shrink-0 transition-colors hover:border-[#FACC15] hover:text-white"
              >
                <User className="h-3.5 w-3.5 text-[#FACC15]" />
                <span className="max-w-[120px] truncate">{displayName || 'Player'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                aria-label="Sign in with Google"
                className="font-nav inline-flex h-8 sm:h-auto items-center justify-center gap-1 rounded-md border border-[#262833] bg-[#121318] px-2 sm:px-2.5 sm:py-1.5 text-xs font-bold uppercase tracking-wider text-zinc-100 whitespace-nowrap shrink-0 transition-colors hover:border-[#FACC15] hover:text-[#FACC15]"
              >
                <LogIn className="h-3.5 w-3.5 text-[#FACC15]" />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenSubmit}
              className="font-nav inline-flex h-8 sm:h-auto items-center gap-1 rounded-md bg-[#E11D48] px-2.5 sm:px-3 sm:py-1.5 text-[11px] sm:text-sm font-bold uppercase tracking-wider text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#FB2C56] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>
                Submit<span className="hidden min-[390px]:inline"> Game</span>
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Slide-Out Burger Menu Drawer */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation menu"
          className="fixed inset-0 z-50 flex bg-black/75 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMenuOpen(false);
          }}
        >
          <aside className="flex h-full w-full max-w-xs flex-col justify-between border-r border-[#262833] bg-[#0B0C10] shadow-2xl">
            <div className="overflow-y-auto p-5">
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-[#1F212B] pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E11D48] text-white">
                    <Gamepad2 className="h-4 w-4" />
                  </span>
                  <span className="font-hero text-base tracking-[-0.02em] text-white">
                    k1ra.exe <span className="text-[#E11D48]">arcade</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg border border-[#262833] bg-[#121318] p-1.5 text-zinc-400 transition-colors hover:border-white hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Main Navigation Links */}
              <nav aria-label="Burger menu sections" className="font-nav mt-5 space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors ${
                        active
                          ? 'border-[#E11D48]/60 bg-[#171822] text-white'
                          : 'border-transparent bg-transparent text-zinc-300 hover:bg-[#12131A] hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          active ? 'text-[#FACC15]' : 'text-zinc-500'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-bold uppercase tracking-wider">{item.label}</div>
                        <div className="mt-0.5 font-sans text-xs font-normal text-zinc-400">
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </nav>

              {/* Top Ranked Quick Access */}
              {quickLaunch.length > 0 && (
                <div className="mt-7 border-t border-[#1F212B] pt-5">
                  <div className="flex items-center justify-between px-1">
                    <span className="font-stats text-xs font-bold tracking-[0.12em] text-zinc-400">
                      Top Ranked Right Now
                    </span>
                    <Flame className="h-3.5 w-3.5 text-[#E11D48]" />
                  </div>
                  <div className="mt-3 space-y-1.5">
                    {quickLaunch.map((game, idx) => {
                      const rank = idx + 1;
                      return (
                        <button
                          key={game.id}
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onInspectGame(game.id);
                          }}
                          className="group flex w-full items-center gap-2.5 rounded-lg p-2 text-left transition-colors hover:bg-[#151720]"
                        >
                          <div className="h-9 w-11 shrink-0 overflow-hidden rounded-md border border-[#262833]">
                            <GameCover
                              title={game.title}
                              genre={game.genre}
                              coverImage={game.coverImage}
                              compact
                              className="h-full w-full"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              {rank === 1 && <Crown className="h-3 w-3 shrink-0 text-[#FACC15]" />}
                              <span className="font-game truncate text-xs text-zinc-200 group-hover:text-white">
                                {game.title}
                              </span>
                            </div>
                            <div className="font-stats mt-0.5 text-[11px] font-semibold tracking-wider text-zinc-500">
                              #{String(rank).padStart(2, '0')} · {game.totalVotes} VOTES
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Account & Submit Actions */}
            <div className="space-y-2.5 border-t border-[#1F212B] p-5">
              {isSignedIn ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onEditDisplayName();
                    }}
                    className="font-nav flex w-full items-center gap-2.5 rounded-lg border border-[#262833] bg-[#121318] px-3 py-2 text-left transition-colors hover:border-[#FACC15]"
                  >
                    <User className="h-4 w-4 text-[#FACC15] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-white">
                        {displayName || 'Player'}
                      </div>
                      <div className="truncate font-sans text-[11px] font-normal text-zinc-400">
                        {userEmail || 'Edit display name'}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="font-nav flex w-full items-center justify-center gap-1.5 rounded-md border border-[#262833] bg-[#121318] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-zinc-300 transition-colors hover:border-white hover:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onSignIn();
                  }}
                  className="font-nav flex w-full items-center justify-center gap-1.5 rounded-md border border-[#FACC15]/50 bg-[#16140C] px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#FACC15] transition-colors hover:bg-[#FACC15] hover:text-[#08080A]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign in with Google</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenSubmit();
                }}
                className="font-nav flex w-full items-center justify-center gap-1.5 rounded-md bg-[#E11D48] px-3 py-1.5 text-xs sm:text-sm font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#FB2C56]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Submit a Game</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
