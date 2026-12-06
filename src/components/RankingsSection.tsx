import { ArrowBigUp, Crown, MessageSquare } from 'lucide-react';
import type { Game } from '../types';
import { GameCover } from './GameCover';
import { StarRating } from './StarRating';
import { getGameTitleFontClass } from '../utils/gameTypography';

interface RankingsSectionProps {
  games: Game[];
  loading: boolean;
  error?: string | null;
  onRetry?: () => void;
  onVote: (gameId: string) => void;
  onSelectGame: (gameId: string) => void;
}

export function RankingsSection({
  games,
  loading,
  error = null,
  onRetry,
  onVote,
  onSelectGame,
}: RankingsSectionProps) {
  const rankedGames = [...games].sort((a, b) => {
    if (b.totalVotes !== a.totalVotes) return b.totalVotes - a.totalVotes;
    if (b.averageRating !== a.averageRating) return b.averageRating - a.averageRating;
    return a.title.localeCompare(b.title);
  });

  const first = rankedGames[0];
  const second = rankedGames[1];
  const third = rankedGames[2];
  const maxVotes = Math.max(1, first?.totalVotes ?? 1);

  const podiumCards = [
    second ? { game: second, rank: 2, tilt: 'lg:rotate-[-3deg] lg:translate-y-3', badge: 'bg-white text-[#08080A]', border: 'border-[#2C2F3E]' } : null,
    first ? { game: first, rank: 1, tilt: 'lg:z-20 lg:scale-[1.03]', badge: 'bg-[#FACC15] text-[#08080A]', border: 'border-[#FACC15]/80' } : null,
    third ? { game: third, rank: 3, tilt: 'lg:rotate-[3deg] lg:translate-y-3', badge: 'bg-[#E11D48] text-white', border: 'border-[#E11D48]/50' } : null,
  ].filter(Boolean) as {
    game: Game;
    rank: number;
    tilt: string;
    badge: string;
    border: string;
  }[];

  return (
    <section aria-labelledby="rankings-heading" className="pb-12">
      <div className="flex flex-col gap-2 border-b border-[#1F212B] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="rankings-heading" className="font-hero text-2xl tracking-[-0.035em] text-white sm:text-3xl">
            Rankings
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Live leaderboard ordered by total votes across k1ra.exe arcade. Cast a vote to move titles up in real time.
          </p>
        </div>
        <span className="font-stats text-xs font-bold tracking-[0.12em] text-zinc-400">
          {rankedGames.length} ranked games
        </span>
      </div>

      {loading ? (
        <div className="mt-8 space-y-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-20 animate-pulse rounded-xl border border-[#262833] bg-[#101116]" />
          ))}
        </div>
      ) : error && rankedGames.length === 0 ? (
        <div className="mt-8 rounded-xl border border-[#262833] bg-[#101116] p-12 text-center">
          <p className="text-sm text-zinc-300">Unable to load rankings right now.</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="font-nav mt-4 rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#FB2C56]"
            >
              Try Again
            </button>
          )}
        </div>
      ) : rankedGames.length === 0 ? (
        <div className="mt-8 rounded-xl border border-[#262833] bg-[#101116] p-12 text-center text-sm text-zinc-400">
          No games have been added yet.
        </div>
      ) : (
        <>
          {/* Fanned 3D Podium Deck (2 - 1 - 3) */}
          <div
            className="mt-8 grid grid-cols-1 gap-5 py-3 lg:grid-cols-3 lg:items-center"
            style={{ perspective: '1100px' }}
          >
            {podiumCards.map(({ game, rank, tilt, badge, border }) => {
              const titleFontClass = getGameTitleFontClass(game.id, game.title);
              return (
              <article
                key={game.id}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#101116] shadow-2xl transition-transform duration-200 hover:rotate-0 hover:translate-y-0 ${border} ${tilt}`}
              >
                <div>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => onSelectGame(game.id)}
                      className="block w-full text-left"
                    >
                      <GameCover
                        title={game.title}
                        genre={game.genre}
                        coverImage={game.coverImage}
                        className="aspect-[16/10] w-full"
                      />
                    </button>
                    <div
                      className={`font-stats absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold tracking-wider ${badge}`}
                    >
                      {rank === 1 && <Crown className="h-3.5 w-3.5" />}
                      <span>RANK 0{rank}</span>
                    </div>
                  </div>

                  <div className="p-5 pb-3">
                    <div className="text-xs text-zinc-400">
                      {game.genre} · {game.sourceType === 'curator' ? "k1ra's Pick" : `By ${game.submittedBy}`}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectGame(game.id)}
                      className="mt-1.5 block text-left"
                    >
                      <h3 className={`text-xl text-white hover:text-[#FACC15] ${titleFontClass}`}>
                        {game.title}
                      </h3>
                    </button>
                    <div className="mt-2">
                      <StarRating value={game.averageRating} count={game.ratingCount} size="sm" />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#1D1F29] px-5 py-3.5">
                  <span
                    className={`font-stats text-sm font-bold tracking-wider ${
                      rank === 1 ? 'text-[#FACC15]' : 'text-white'
                    }`}
                  >
                    {game.totalVotes} {game.totalVotes === 1 ? 'vote' : 'votes'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onVote(game.id)}
                    aria-pressed={game.viewerHasVoted}
                    className={`font-nav inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide whitespace-nowrap transition-colors ${
                      game.viewerHasVoted
                        ? 'border-[#E11D48] bg-[#E11D48] text-white'
                        : 'border-[#2E303D] bg-[#181A22] text-zinc-200 hover:border-[#E11D48]'
                    }`}
                  >
                    <ArrowBigUp className={`h-4 w-4 ${game.viewerHasVoted ? 'fill-white' : ''}`} />
                    {game.viewerHasVoted ? 'Voted' : 'Vote'}
                  </button>
                </div>
              </article>
              );
            })}
          </div>

          {/* Complete Leaderboard Table */}
          <div className="mt-10 overflow-hidden rounded-xl border border-[#262833] bg-[#101116]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#262833] bg-[#0B0C10] text-xs font-semibold text-zinc-400">
                    <th className="w-12 sm:w-20 px-3 sm:px-4 py-3.5">Rank</th>
                    <th className="px-2 sm:px-4 py-3.5">Title</th>
                    <th className="hidden md:table-cell px-4 py-3.5">Rating</th>
                    <th className="hidden sm:table-cell px-4 py-3.5 text-right">Notes</th>
                    <th className="w-16 sm:w-40 px-2 sm:px-4 py-3.5 text-right">Votes</th>
                    <th className="w-20 sm:w-28 px-3 sm:px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D1F29]">
                  {rankedGames.map((game, index) => {
                    const rank = index + 1;
                    const sharePct = Math.round((game.totalVotes / maxVotes) * 100);
                    const titleFontClass = getGameTitleFontClass(game.id, game.title);
                    return (
                      <tr key={game.id} className="transition-colors hover:bg-[#161821]">
                        <td className="px-3 sm:px-4 py-3 sm:py-3.5 align-middle">
                          <span
                            className={`font-stats text-sm sm:text-base font-bold ${
                              rank === 1
                                ? 'text-[#FACC15]'
                                : rank === 2
                                  ? 'text-white'
                                  : rank === 3
                                    ? 'text-[#E11D48]'
                                    : 'text-zinc-500'
                            }`}
                          >
                            {String(rank).padStart(2, '0')}
                          </span>
                        </td>

                        <td className="px-2 sm:px-4 py-3 sm:py-3.5 align-middle max-w-[140px] sm:max-w-none">
                          <div className="flex items-center gap-2.5 sm:gap-3.5">
                            <button
                              type="button"
                              onClick={() => onSelectGame(game.id)}
                              className="hidden sm:block h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-[#262833]"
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
                                className={`block max-w-full truncate text-xs sm:text-sm text-white hover:text-[#FACC15] text-left ${titleFontClass}`}
                              >
                                {game.title}
                              </button>
                              <div className="mt-0.5 truncate text-[11px] sm:text-xs text-zinc-400">
                                {game.genre} · {game.sourceType === 'curator' ? "k1ra's Pick" : game.submittedBy}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="hidden md:table-cell px-4 py-3.5 align-middle">
                          <StarRating value={game.averageRating} count={game.ratingCount} size="sm" />
                        </td>

                        <td className="hidden sm:table-cell px-4 py-3.5 align-middle text-right">
                          <button
                            type="button"
                            onClick={() => onSelectGame(game.id)}
                            className="font-stats inline-flex items-center gap-1 text-xs font-semibold text-zinc-400 hover:text-white"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>{game.reviewCount + game.commentCount}</span>
                          </button>
                        </td>

                        <td className="px-2 sm:px-4 py-3 sm:py-3.5 align-middle text-right">
                          <div className="flex flex-col items-end gap-1">
                            <span className="font-stats text-xs sm:text-sm font-bold text-white">
                              {game.totalVotes}
                            </span>
                            <div className="hidden sm:block h-1 w-24 overflow-hidden rounded-full bg-[#1D1F29]">
                              <div
                                className={`h-full transition-all duration-200 ${
                                  rank === 1 ? 'bg-[#FACC15]' : 'bg-[#E11D48]'
                                }`}
                                style={{ width: `${sharePct}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="px-3 sm:px-4 py-3 sm:py-3.5 align-middle text-right">
                          <button
                            type="button"
                            onClick={() => onVote(game.id)}
                            aria-pressed={game.viewerHasVoted}
                            className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2.5 sm:px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
                              game.viewerHasVoted
                                ? 'border-[#E11D48] bg-[#E11D48] text-white'
                                : 'border-[#2E303D] bg-[#181A22] text-zinc-200 hover:border-[#E11D48]'
                            }`}
                          >
                            <ArrowBigUp className={`h-3.5 w-3.5 ${game.viewerHasVoted ? 'fill-white' : ''}`} />
                            <span>{game.viewerHasVoted ? 'Voted' : 'Vote'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
