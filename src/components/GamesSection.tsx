import { ArrowBigUp, LayoutGrid, List, MessageSquare, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Game } from '../types';
import { GameCover } from './GameCover';
import { StarRating } from './StarRating';
import { getGameTitleFontClass } from '../utils/gameTypography';

interface GamesSectionProps {
  games: Game[];
  loading: boolean;
  error?: string | null;
  onRetry?: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onVote: (gameId: string) => void;
  onSelectGame: (gameId: string) => void;
  onOpenSubmit: () => void;
}

type CollectionFilter = 'all' | 'curator' | 'community';
type ViewMode = 'grid' | 'list';

export function GamesSection({
  games,
  loading,
  error = null,
  onRetry,
  searchQuery,
  onSearchChange,
  onVote,
  onSelectGame,
  onOpenSubmit,
}: GamesSectionProps) {
  const [collection, setCollection] = useState<CollectionFilter>('all');
  const [genreFilter, setGenreFilter] = useState<string>('All');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const genres = useMemo(() => {
    const set = new Set<string>();
    games.forEach((g) => {
      const primary = g.genre.split('·')[0].trim();
      if (primary) set.add(primary);
    });
    return ['All', ...Array.from(set).sort()];
  }, [games]);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return games.filter((game) => {
      if (collection !== 'all' && game.sourceType !== collection) return false;
      if (genreFilter !== 'All') {
        const primary = game.genre.split('·')[0].trim();
        if (primary !== genreFilter) return false;
      }
      if (q) {
        const hay = `${game.title} ${game.genre} ${game.platform} ${game.submittedBy}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [games, collection, genreFilter, searchQuery]);

  const rankMap = useMemo(() => {
    const map = new Map<string, number>();
    games.forEach((g, idx) => map.set(g.id, idx + 1));
    return map;
  }, [games]);

  return (
    <section aria-labelledby="games-heading" className="pb-12 pt-4">
      {/* Header & Filter Strip */}
      <div className="flex flex-col gap-4 border-b border-[#1F212B] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 id="games-heading" className="font-hero text-xl tracking-[-0.035em] text-white sm:text-2xl">
            All Games
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Browse k1ra.exe picks & community submissions. Vote, rate, review, or discuss any title.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Segmented Collection Tabs */}
          <div className="font-nav inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-[#262833] bg-[#121318] p-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'curator', label: "k1ra's Picks" },
                { id: 'community', label: 'Community' },
              ] as const
            ).map((tab) => {
              const active = collection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCollection(tab.id)}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] sm:px-3 sm:text-xs font-extrabold uppercase tracking-wide whitespace-nowrap shrink-0 transition-colors ${
                    active ? 'bg-[#E11D48] text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <label className="sr-only" htmlFor="genre-filter">
            Filter by genre
          </label>
          <select
            id="genre-filter"
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            className="rounded-lg border border-[#262833] bg-[#121318] px-2.5 py-2 sm:px-3 text-xs font-semibold text-zinc-200 focus:border-[#E11D48] focus:outline-none"
          >
            {genres.map((g) => (
              <option key={g} value={g}>
                {g === 'All' ? 'All Genres' : g}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center rounded-lg border border-[#262833] bg-[#121318] p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-md p-1.5 transition-colors ${
                viewMode === 'grid' ? 'bg-white text-[#08080A]' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`rounded-md p-1.5 transition-colors ${
                viewMode === 'list' ? 'bg-white text-[#08080A]' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search games..."
              className="w-full rounded-lg border border-[#262833] bg-[#121318] py-2 pl-8 pr-3 text-xs text-white placeholder-zinc-500 focus:border-[#E11D48] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse rounded-xl border border-[#262833] bg-[#121318]"
            />
          ))}
        </div>
      ) : error && games.length === 0 ? (
        <div className="mt-8 rounded-xl border border-[#262833] bg-[#121318] px-6 py-12 text-center">
          <h3 className="font-display text-lg font-bold text-white">Unable to load games</h3>
          <p className="mt-1 text-sm text-zinc-400">
            Please check your connection and try again.
          </p>
          {onRetry && (
            <div className="mt-5">
              <button
                type="button"
                onClick={onRetry}
                className="font-nav rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#FB2C56]"
              >
                Try Again
              </button>
            </div>
          )}
        </div>
      ) : filteredGames.length === 0 ? (
        <div className="mt-8 rounded-xl border border-[#262833] bg-[#121318] px-6 py-12 text-center">
          <h3 className="font-display text-lg font-bold text-white">No matching games found</h3>
          <p className="mt-1 text-sm text-zinc-400">
            Clear your filters or submit a new title to the collection.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setCollection('all');
                setGenreFilter('All');
                onSearchChange('');
              }}
              className="rounded-lg border border-[#262833] bg-[#181A22] px-4 py-2 text-xs font-semibold text-white hover:border-zinc-500"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={onOpenSubmit}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-bold text-white hover:bg-[#FB2C56]"
            >
              <Plus className="h-3.5 w-3.5" />
              Submit Game
            </button>
          </div>
        </div>
      ) : viewMode === 'list' ? (
        <div className="mt-6 divide-y divide-[#1D1F29] overflow-hidden rounded-xl border border-[#262833] bg-[#101116]">
          {filteredGames.map((game) => {
            const rank = rankMap.get(game.id) ?? 0;
            const titleFontClass = getGameTitleFontClass(game.id, game.title);
            return (
              <div
                key={game.id}
                className="flex flex-col gap-3 p-4 transition-colors hover:bg-[#161821] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="font-stats w-8 shrink-0 text-sm font-bold text-[#FACC15]">
                    #{String(rank).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectGame(game.id)}
                    className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-[#262833]"
                  >
                    <GameCover
                      title={game.title}
                      genre={game.genre}
                      coverImage={game.coverImage}
                      compact
                      className="h-full w-full"
                    />
                  </button>
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelectGame(game.id)}
                      className={`block truncate text-sm text-white hover:text-[#FACC15] text-left ${titleFontClass}`}
                    >
                      {game.title}
                    </button>
                    <div className="mt-0.5 truncate text-xs text-zinc-400">
                      {game.genre} · {game.platform} · {game.releaseYear} ·{' '}
                      {game.sourceType === 'curator' ? "k1ra's Pick" : game.submittedBy}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <StarRating value={game.averageRating} count={game.ratingCount} size="sm" />
                  <button
                    type="button"
                    onClick={() => onSelectGame(game.id)}
                    className="font-stats inline-flex items-center gap-1 text-xs font-semibold text-zinc-400 hover:text-white"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>{game.reviewCount + game.commentCount}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onVote(game.id)}
                    aria-pressed={game.viewerHasVoted}
                    className={`font-stats inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      game.viewerHasVoted
                        ? 'border-[#E11D48] bg-[#E11D48] text-white'
                        : 'border-[#2E303D] bg-[#181A22] text-zinc-200 hover:border-[#E11D48]'
                    }`}
                  >
                    <ArrowBigUp className={`h-3.5 w-3.5 ${game.viewerHasVoted ? 'fill-white' : ''}`} />
                    <span>{game.totalVotes}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {filteredGames.map((game) => {
            const rank = rankMap.get(game.id) ?? 0;
            const titleFontClass = getGameTitleFontClass(game.id, game.title);
            return (
              <article
                key={game.id}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#262833] bg-[#101116] transition-transform duration-200 hover:-translate-y-1 hover:border-zinc-500"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onSelectGame(game.id)}
                    className="relative block w-full text-left focus-visible:outline-2 focus-visible:outline-[#E11D48]"
                  >
                    <GameCover
                      title={game.title}
                      genre={game.genre}
                      coverImage={game.coverImage}
                      className="aspect-[16/10] w-full"
                    />
                    <span className="font-stats absolute left-3 top-3 rounded bg-[#08080A]/85 px-2 py-0.5 text-[11px] font-bold text-[#FACC15] backdrop-blur-sm">
                      #{String(rank).padStart(2, '0')}
                    </span>
                  </button>

                  <div className="p-4 pb-2.5">
                    <div className="truncate text-[11px] text-zinc-400">
                      {game.genre} · {game.releaseYear} ·{' '}
                      <span className={game.sourceType === 'curator' ? 'font-semibold text-white' : ''}>
                        {game.sourceType === 'curator' ? "k1ra's Pick" : game.submittedBy}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectGame(game.id)}
                      className="mt-1.5 block w-full text-left"
                    >
                      <h3 className={`truncate text-base text-white transition-colors group-hover:text-[#FACC15] ${titleFontClass}`}>
                        {game.title}
                      </h3>
                    </button>

                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                      {game.summary}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#1D1F29] px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <StarRating value={game.averageRating} count={game.ratingCount} size="sm" />
                    <button
                      type="button"
                      onClick={() => onSelectGame(game.id)}
                      className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
                      aria-label={`Open reviews and comments for ${game.title}`}
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span className="font-stats text-[11px] font-semibold">
                        {game.reviewCount + game.commentCount}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onVote(game.id)}
                    aria-pressed={game.viewerHasVoted}
                    className={`font-stats inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                      game.viewerHasVoted
                        ? 'border-[#E11D48] bg-[#E11D48] text-white'
                        : 'border-[#2E303D] bg-[#181A22] text-zinc-200 hover:border-[#E11D48]'
                    }`}
                  >
                    <ArrowBigUp className={`h-3.5 w-3.5 ${game.viewerHasVoted ? 'fill-white' : ''}`} />
                    <span>{game.totalVotes}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
