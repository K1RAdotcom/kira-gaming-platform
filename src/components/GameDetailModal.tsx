import { ArrowBigUp, CornerDownRight, LogIn, MessageSquare, Star, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Game, GameComment, RatingDistribution, Review } from '../types';
import {
  fetchGameDetail,
  formatRelativeDate,
  postCommentApi,
  postReviewApi,
  rateGameApi,
} from '../utils/guest';
import { GameCover } from './GameCover';
import { StarRating } from './StarRating';

interface GameDetailModalProps {
  gameId: string;
  rank: number;
  displayName: string;
  idToken: string | null;
  isSignedIn: boolean;
  onSignIn: () => Promise<string | null>;
  getFreshToken: () => Promise<string | null>;
  onUpdateDisplayName: (name: string) => void;
  onVote: (gameId: string) => void;
  onGameUpdated: (game: Game) => void;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
  onClose: () => void;
}

export function GameDetailModal({
  gameId,
  rank,
  displayName,
  idToken,
  isSignedIn,
  onSignIn,
  getFreshToken,
  onUpdateDisplayName,
  onVote,
  onGameUpdated,
  onNotify,
  onClose,
}: GameDetailModalProps) {
  const [game, setGame] = useState<Game | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [comments, setComments] = useState<GameComment[]>([]);
  const [distribution, setDistribution] = useState<RatingDistribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'reviews' | 'comments'>('reviews');

  // Review composer state
  const [reviewAuthor, setReviewAuthor] = useState(displayName);
  const [reviewStars, setReviewStars] = useState(5);
  const [reviewHeadline, setReviewHeadline] = useState('');
  const [reviewPros, setReviewPros] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Comment composer state
  const [commentAuthor, setCommentAuthor] = useState(displayName);
  const [commentBody, setCommentBody] = useState('');
  const [replyTo, setReplyTo] = useState<GameComment | null>(null);
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    setReviewAuthor((prev) => prev || displayName);
    setCommentAuthor((prev) => prev || displayName);
  }, [displayName]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchGameDetail(gameId, idToken)
      .then((detail) => {
        if (!active) return;
        setGame(detail.game);
        setReviews(detail.reviews);
        setComments(detail.comments);
        setDistribution(detail.distribution);
        if (detail.game.viewerRating) {
          setReviewStars(detail.game.viewerRating);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load game details');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [gameId, idToken]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleRate = async (stars: number) => {
    if (!game) return;
    let token = await getFreshToken();
    if (!token) {
      token = await onSignIn();
      if (!token) return;
    }
    try {
      const nameToUse = displayName || 'Player';
      const result = await rateGameApi(game.id, stars, nameToUse, token);
      setGame(result.game);
      setDistribution(result.distribution);
      setReviewStars(stars);
      onGameUpdated(result.game);
      onNotify(`Rated ${game.title} ${stars}/5 stars`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save rating', 'error');
    }
  };

  const handleVoteClick = () => {
    if (!game) return;
    onVote(game.id);
    if (isSignedIn) {
      setGame((prev) =>
        prev
          ? {
              ...prev,
              viewerHasVoted: !prev.viewerHasVoted,
              totalVotes: prev.viewerHasVoted ? Math.max(0, prev.totalVotes - 1) : prev.totalVotes + 1,
            }
          : prev
      );
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!game) return;
    let token = await getFreshToken();
    if (!token) {
      token = await onSignIn();
      if (!token) return;
    }

    const author = reviewAuthor.trim();
    if (!author) {
      onNotify('Enter a display name to post your review.', 'error');
      return;
    }
    if (reviewHeadline.trim().length < 3 || reviewBody.trim().length < 10) {
      onNotify('Please add a short headline and at least 10 characters in your review.', 'error');
      return;
    }

    setSubmittingReview(true);
    try {
      onUpdateDisplayName(author);
      const res = await postReviewApi(
        game.id,
        {
          authorName: author,
          stars: reviewStars,
          headline: reviewHeadline.trim(),
          body: reviewBody.trim(),
          pros: reviewPros.trim(),
        },
        token
      );
      setReviews((prev) => [res.review, ...prev]);
      setGame(res.game);
      setDistribution(res.distribution);
      onGameUpdated(res.game);
      setReviewHeadline('');
      setReviewPros('');
      setReviewBody('');
      onNotify('Review published');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to post review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!game) return;
    let token = await getFreshToken();
    if (!token) {
      token = await onSignIn();
      if (!token) return;
    }

    const author = commentAuthor.trim();
    if (!author) {
      onNotify('Enter a display name to join the discussion.', 'error');
      return;
    }
    if (commentBody.trim().length < 2) {
      onNotify('Please enter a comment before posting.', 'error');
      return;
    }

    setSubmittingComment(true);
    try {
      onUpdateDisplayName(author);
      const res = await postCommentApi(
        game.id,
        {
          authorName: author,
          body: commentBody.trim(),
          parentId: replyTo ? replyTo.id : null,
        },
        token
      );
      setComments((prev) => [...prev, res.comment]);
      setGame(res.game);
      onGameUpdated(res.game);
      setCommentBody('');
      setReplyTo(null);
      onNotify('Comment posted');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to post comment', 'error');
    } finally {
      setSubmittingComment(false);
    }
  };

  const threadedComments = useMemo(() => {
    const topLevel = comments.filter((c) => !c.parentId);
    const repliesByParent = new Map<string, GameComment[]>();
    comments.forEach((c) => {
      if (c.parentId) {
        const list = repliesByParent.get(c.parentId) ?? [];
        list.push(c);
        repliesByParent.set(c.parentId, list);
      }
    });
    return { topLevel, repliesByParent };
  }, [comments]);

  const maxDistCount = useMemo(
    () => Math.max(1, ...distribution.map((d) => d.count)),
    [distribution]
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game details"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#262833] bg-[#0D0E12] shadow-2xl">
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between border-b border-[#262833] px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-400">
            <span className="font-mono font-bold text-[#FACC15] tabular-nums">Rank #{rank}</span>
            {game && (
              <>
                <span aria-hidden="true">·</span>
                <span>{game.sourceType === 'curator' ? 'My Pick' : `Submitted by ${game.submittedBy}`}</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close game details"
            className="rounded-lg border border-[#262833] bg-[#121318] p-1.5 text-zinc-400 transition-colors hover:border-zinc-500 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-5 sm:p-7">
          {loading ? (
            <div className="space-y-4">
              <div className="h-56 animate-pulse rounded-xl bg-[#121318]" />
              <div className="h-24 animate-pulse rounded-xl bg-[#121318]" />
            </div>
          ) : error || !game ? (
            <div className="py-12 text-center text-sm text-zinc-400">
              {error || 'Game could not be found.'}
            </div>
          ) : (
            <>
              {!isSignedIn && (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FACC15]/35 bg-[#16140C] px-4 py-2.5">
                  <span className="text-xs text-zinc-200">
                    Sign in with Google to vote, rate stars, and post reviews or comments.
                  </span>
                  <button
                    type="button"
                    onClick={() => void onSignIn()}
                    className="font-nav inline-flex items-center gap-1.5 rounded-md bg-[#FACC15] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#08080A] transition-colors hover:bg-yellow-300"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Sign In</span>
                  </button>
                </div>
              )}

              {/* Hero Summary Grid */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
                <div className="md:col-span-5">
                  <GameCover
                    title={game.title}
                    genre={game.genre}
                    coverImage={game.coverImage}
                    className="aspect-[4/3] w-full rounded-xl border border-[#262833]"
                  />
                </div>

                <div className="flex flex-col justify-between gap-4 md:col-span-7">
                  <div>
                    <div className="text-xs text-zinc-400">
                      {game.genre} · {game.platform} · <span className="font-mono tabular-nums">{game.releaseYear}</span>
                    </div>
                    <h2 className="mt-1.5 font-game text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                      {game.title}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-zinc-300">{game.summary}</p>
                  </div>

                  {/* Vote + Star Rating Action Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#262833] pt-4">
                    <div>
                      <div className="text-xs font-medium text-zinc-400">Your Star Rating</div>
                      <div className="mt-1 flex items-center gap-2">
                        <StarRating
                          value={game.viewerRating ?? game.averageRating}
                          interactive
                          size="lg"
                          showValue={false}
                          onRate={handleRate}
                        />
                        <span className="font-mono text-xs text-zinc-300 tabular-nums">
                          {game.viewerRating
                            ? `You: ${game.viewerRating}/5 · Avg ${game.averageRating.toFixed(1)}`
                            : `Avg ${game.averageRating > 0 ? game.averageRating.toFixed(1) : '—'} (${game.ratingCount})`}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleVoteClick}
                      aria-pressed={game.viewerHasVoted}
                      className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors ${
                        game.viewerHasVoted
                          ? 'border-[#E11D48] bg-[#E11D48] text-white'
                          : 'border-[#2E303D] bg-[#1A1B22] text-white hover:border-[#E11D48]'
                      }`}
                    >
                      <ArrowBigUp className={`h-4 w-4 ${game.viewerHasVoted ? 'fill-white' : ''}`} />
                      <span className="font-mono tabular-nums">{game.totalVotes}</span>
                      <span>{game.viewerHasVoted ? 'Voted' : 'Vote'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Curator / Submitter Note + Rating Breakdown */}
              <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-12">
                {game.curatorNote && (
                  <div className="rounded-xl border border-[#262833] bg-[#121318] p-4 md:col-span-7">
                    <div className="text-xs font-semibold text-[#FACC15]">
                      {game.sourceType === 'curator' ? "k1ra.exe's Note" : `Why ${game.submittedBy} recommends it`}
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">{game.curatorNote}</p>
                  </div>
                )}

                <div
                  className={`rounded-xl border border-[#262833] bg-[#121318] p-4 ${
                    game.curatorNote ? 'md:col-span-5' : 'md:col-span-12'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span className="font-semibold text-white">Rating Breakdown</span>
                    <span className="font-mono tabular-nums">{game.ratingCount} ratings</span>
                  </div>
                  <div className="mt-2.5 space-y-1.5">
                    {distribution.map((row) => (
                      <div key={row.stars} className="flex items-center gap-2 text-xs">
                        <span className="inline-flex w-8 items-center gap-0.5 font-mono text-zinc-300 tabular-nums">
                          {row.stars}
                          <Star className="h-3 w-3 fill-[#FACC15] text-[#FACC15]" />
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#1E202B]">
                          <div
                            className="h-full bg-[#FACC15] transition-all duration-200"
                            style={{ width: `${(row.count / maxDistCount) * 100}%` }}
                          />
                        </div>
                        <span className="w-6 text-right font-mono text-zinc-500 tabular-nums">
                          {row.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tabs: Reviews vs Discussion */}
              <div className="mt-8 flex items-center gap-2 border-b border-[#262833] pb-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('reviews')}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                    activeTab === 'reviews'
                      ? 'bg-white text-[#08080A]'
                      : 'bg-[#121318] text-zinc-400 hover:text-white'
                  }`}
                >
                  Reviews ({reviews.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('comments')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                    activeTab === 'comments'
                      ? 'bg-white text-[#08080A]'
                      : 'bg-[#121318] text-zinc-400 hover:text-white'
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Discussion ({comments.length})
                </button>
              </div>

              {/* Reviews Panel */}
              {activeTab === 'reviews' ? (
                <div className="mt-6 space-y-6">
                  <form
                    onSubmit={handleSubmitReview}
                    className="rounded-xl border border-[#262833] bg-[#121318] p-5"
                  >
                    <h3 className="font-hero text-sm font-bold text-white">Write a Review</h3>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-zinc-400">
                          Display Name
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={40}
                          value={reviewAuthor}
                          onChange={(e) => setReviewAuthor(e.target.value)}
                          placeholder="Your gamer tag or name"
                          className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#08080A] px-3 py-2 text-sm text-white placeholder-zinc-600 focus:border-[#E11D48] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-400">
                          Your Score
                        </label>
                        <div className="mt-2.5 flex items-center gap-3">
                          <StarRating
                            value={reviewStars}
                            interactive
                            size="md"
                            showValue={false}
                            onRate={(s) => setReviewStars(s)}
                          />
                          <span className="font-mono text-xs text-[#FACC15] tabular-nums">
                            {reviewStars}/5 stars
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium text-zinc-400">
                          Review Headline
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={reviewHeadline}
                          onChange={(e) => setReviewHeadline(e.target.value)}
                          placeholder="Sum up your verdict in one line"
                          className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#08080A] px-3 py-2 text-sm text-white placeholder-zinc-600 focus:border-[#E11D48] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-400">
                          Standout Highlights (optional)
                        </label>
                        <input
                          type="text"
                          maxLength={200}
                          value={reviewPros}
                          onChange={(e) => setReviewPros(e.target.value)}
                          placeholder="e.g. Combat pacing · Soundtrack · Co-op"
                          className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#08080A] px-3 py-2 text-sm text-white placeholder-zinc-600 focus:border-[#E11D48] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="mt-4">
                      <label className="block text-xs font-medium text-zinc-400">
                        Full Review
                      </label>
                      <textarea
                        rows={3}
                        required
                        maxLength={2000}
                        value={reviewBody}
                        onChange={(e) => setReviewBody(e.target.value)}
                        placeholder="What worked, what didn't, and who should play this?"
                        className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#08080A] px-3 py-2 text-sm text-white placeholder-zinc-600 focus:border-[#E11D48] focus:outline-none"
                      />
                    </div>

                    <div className="mt-4 flex justify-end">
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#FB2C56] disabled:opacity-50"
                      >
                        {submittingReview ? 'Publishing...' : 'Publish Review'}
                      </button>
                    </div>
                  </form>

                  {reviews.length === 0 ? (
                    <div className="rounded-xl border border-[#262833] bg-[#121318] p-8 text-center text-sm text-zinc-400">
                      No reviews posted yet. Share the first verdict above.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {reviews.map((rev) => (
                        <article
                          key={rev.id}
                          className="rounded-xl border border-[#262833] bg-[#121318] p-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span className="text-sm font-bold text-white">{rev.authorName}</span>
                              <span aria-hidden="true" className="text-zinc-600">·</span>
                              <StarRating value={rev.stars} showValue={false} size="sm" />
                            </div>
                            <span className="font-mono text-xs text-zinc-500 tabular-nums">
                              {formatRelativeDate(rev.createdAt)}
                            </span>
                          </div>
                          <h4 className="mt-2 font-hero text-base font-bold text-white">
                            {rev.headline}
                          </h4>
                          <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">{rev.body}</p>
                          {rev.pros && (
                            <p className="mt-3 text-xs font-medium text-[#FACC15]">
                              Highlights: {rev.pros}
                            </p>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                /* Comments Panel */
                <div className="mt-6 space-y-6">
                  <form
                    onSubmit={handleSubmitComment}
                    className="rounded-xl border border-[#262833] bg-[#121318] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-hero text-sm font-bold text-white">
                        {replyTo ? `Replying to ${replyTo.authorName}` : 'Join the Discussion'}
                      </h3>
                      {replyTo && (
                        <button
                          type="button"
                          onClick={() => setReplyTo(null)}
                          className="text-xs font-medium text-[#E11D48] hover:underline"
                        >
                          Cancel reply
                        </button>
                      )}
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-1">
                        <label className="block text-xs font-medium text-zinc-400">
                          Display Name
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={40}
                          value={commentAuthor}
                          onChange={(e) => setCommentAuthor(e.target.value)}
                          placeholder="Your name"
                          className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#08080A] px-3 py-2 text-sm text-white placeholder-zinc-600 focus:border-[#E11D48] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-zinc-400">
                          Comment
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={1000}
                          value={commentBody}
                          onChange={(e) => setCommentBody(e.target.value)}
                          placeholder="Share a tip, ask a question, or react to other players..."
                          className="mt-1.5 w-full rounded-lg border border-[#262833] bg-[#08080A] px-3 py-2 text-sm text-white placeholder-zinc-600 focus:border-[#E11D48] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="mt-3 flex justify-end">
                      <button
                        type="submit"
                        disabled={submittingComment}
                        className="rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#FB2C56] disabled:opacity-50"
                      >
                        {submittingComment ? 'Posting...' : replyTo ? 'Post Reply' : 'Post Comment'}
                      </button>
                    </div>
                  </form>

                  {threadedComments.topLevel.length === 0 ? (
                    <div className="rounded-xl border border-[#262833] bg-[#121318] p-8 text-center text-sm text-zinc-400">
                      No comments yet. Start the conversation above.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {threadedComments.topLevel.map((comment) => {
                        const replies = threadedComments.repliesByParent.get(comment.id) ?? [];
                        return (
                          <div
                            key={comment.id}
                            className="rounded-xl border border-[#262833] bg-[#121318] p-4"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-white">
                                {comment.authorName}
                              </span>
                              <span className="font-mono text-xs text-zinc-500 tabular-nums">
                                {formatRelativeDate(comment.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">
                              {comment.body}
                            </p>
                            <button
                              type="button"
                              onClick={() => setReplyTo(comment)}
                              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-zinc-400 transition-colors hover:text-[#FACC15]"
                            >
                              <CornerDownRight className="h-3.5 w-3.5" />
                              Reply
                            </button>

                            {replies.length > 0 && (
                              <div className="mt-3 space-y-2.5 border-t border-[#1E202B] pt-3 pl-4">
                                {replies.map((reply) => (
                                  <div key={reply.id} className="text-sm">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-xs font-bold text-zinc-200">
                                        {reply.authorName}
                                      </span>
                                      <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                                        {formatRelativeDate(reply.createdAt)}
                                      </span>
                                    </div>
                                    <p className="mt-1 text-sm text-zinc-400">{reply.body}</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
