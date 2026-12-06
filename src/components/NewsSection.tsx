import { ExternalLink, Newspaper, RefreshCw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { NewsArticle } from '../types';
import { formatRelativeDate } from '../utils/guest';

interface NewsSectionProps {
  articles: NewsArticle[];
  sources: string[];
  fetchedAt: string;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  partialError?: string;
  onRefresh: () => void;
}

export function NewsSection({
  articles,
  sources,
  fetchedAt,
  loading,
  refreshing,
  error,
  partialError,
  onRefresh,
}: NewsSectionProps) {
  const [selectedSource, setSelectedSource] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const availableSources = useMemo(() => {
    const set = new Set<string>(sources);
    articles.forEach((a) => set.add(a.source));
    return ['All', ...Array.from(set)];
  }, [articles, sources]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((a) => {
      if (selectedSource !== 'All' && a.source !== selectedSource) return false;
      if (q) {
        const hay = `${a.title} ${a.summary} ${a.source} ${a.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [articles, selectedSource, searchQuery]);

  const showFilmstrip = !searchQuery.trim() && filteredArticles.length >= 3;
  const topDispatches = showFilmstrip ? filteredArticles.slice(0, 3) : [];
  const remainingStories = showFilmstrip ? filteredArticles.slice(3) : filteredArticles;

  return (
    <section aria-labelledby="news-heading" className="pb-12">
      <div className="flex flex-col gap-4 border-b border-[#1F212B] pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 id="news-heading" className="font-hero text-2xl tracking-[-0.035em] text-white sm:text-3xl">
            Gaming News
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Live industry dispatches from PC, console, and indie outlets via server proxy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {fetchedAt && (
            <span className="font-stats text-xs font-bold tracking-wider text-zinc-400">
              Updated {formatRelativeDate(fetchedAt)}
            </span>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing || loading}
            className="font-nav inline-flex items-center gap-2 rounded-lg border border-[#2E303D] bg-[#121318] px-3 py-2 text-xs font-extrabold uppercase tracking-wide text-white whitespace-nowrap shrink-0 transition-colors hover:border-[#E11D48] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[#FACC15]' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Feed'}</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="font-nav flex flex-wrap items-center gap-1.5">
          {availableSources.map((src) => {
            const active = selectedSource === src;
            return (
              <button
                key={src}
                type="button"
                onClick={() => setSelectedSource(src)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border-white bg-white text-[#08080A]'
                    : 'border-[#262833] bg-[#121318] text-zinc-300 hover:border-zinc-500 hover:text-white'
                }`}
              >
                {src}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter headlines..."
            className="w-full rounded-lg border border-[#262833] bg-[#121318] py-2 pl-9 pr-3 text-sm text-white placeholder-zinc-500 focus:border-[#E11D48] focus:outline-none"
          />
        </div>
      </div>

      {partialError && (
        <div className="mt-5 rounded-lg border border-[#FACC15]/40 bg-[#1A170B] px-4 py-3 text-xs text-[#FACC15]">
          {partialError}
        </div>
      )}

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-xl border border-[#262833] bg-[#101116]" />
          ))}
        </div>
      ) : error && articles.length === 0 ? (
        <div className="mt-8 rounded-xl border border-[#262833] bg-[#101116] px-6 py-14 text-center">
          <Newspaper className="mx-auto h-8 w-8 text-zinc-500" />
          <h3 className="mt-3 font-display text-lg font-bold text-white">Unable to fetch live feeds</h3>
          <p className="mt-1 text-sm text-zinc-400">{error}</p>
          <button
            type="button"
            onClick={onRefresh}
            className="mt-5 rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-bold text-white hover:bg-[#FB2C56]"
          >
            Try Again
          </button>
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="mt-8 rounded-xl border border-[#262833] bg-[#101116] px-6 py-12 text-center text-sm text-zinc-400">
          No news headlines match your current filter.
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {/* Perspective 3-Panel Top Dispatch Strip */}
          {showFilmstrip && (
            <div
              className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:items-stretch"
              style={{ perspective: '1100px' }}
            >
              {topDispatches.map((article, idx) => {
                const showImage = Boolean(article.imageUrl) && !failedImages[article.id];
                const tiltClass =
                  idx === 0
                    ? 'lg:[transform:rotateY(6deg)] lg:hover:[transform:rotateY(0deg)]'
                    : idx === 2
                      ? 'lg:[transform:rotateY(-6deg)] lg:hover:[transform:rotateY(0deg)]'
                      : 'lg:z-10 lg:border-[#FACC15]/60';
                return (
                  <article
                    key={article.id}
                    className={`flex flex-col justify-between overflow-hidden rounded-2xl border border-[#262833] bg-[#101116] transition-transform duration-200 ${tiltClass}`}
                  >
                    <div>
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0B0C10]">
                        {showImage ? (
                          <img
                            src={article.imageUrl}
                            alt={article.title}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({ ...prev, [article.id]: true }))
                            }
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#171820] via-[#0B0C10] to-[#260911] p-5">
                            <span className="font-mono text-xs font-bold text-[#FACC15]">
                              {article.source}
                            </span>
                            <span className="font-nav text-xl font-bold text-white">
                              {article.category}
                            </span>
                          </div>
                        )}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101116] via-transparent to-transparent"
                        />
                      </div>

                      <div className="p-5 pb-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                          <span className="font-bold text-[#E11D48]">Featured Wire</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#FACC15]">{article.source}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-stats tabular-nums">
                            {formatRelativeDate(article.publishedAt)}
                          </span>
                        </div>
                        <h3 className="mt-2 font-sans text-lg font-bold leading-snug tracking-[-0.01em] text-white">
                          <a
                            href={article.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[#FACC15]"
                          >
                            {article.title}
                          </a>
                        </h3>
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                          {article.summary}
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-[#1D1F29] px-5 py-3">
                      <a
                        href={article.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-white hover:text-[#FACC15]"
                      >
                        <span>Read Full Story</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Remaining Stories Grid */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {remainingStories.map((article) => {
              const showImage = Boolean(article.imageUrl) && !failedImages[article.id];
              return (
                <article
                  key={article.id}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#262833] bg-[#101116] transition-transform duration-200 hover:-translate-y-1 hover:border-zinc-500"
                >
                  <div>
                    {showImage ? (
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0B0C10]">
                        <img
                          src={article.imageUrl}
                          alt={article.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [article.id]: true }))
                          }
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex aspect-[16/9] w-full flex-col justify-between bg-gradient-to-br from-[#161720] via-[#0E0F14] to-[#1D0B10] p-5">
                        <span className="font-mono text-xs font-semibold text-[#FACC15]">
                          {article.source}
                        </span>
                        <span className="font-nav text-lg font-bold text-white/90 line-clamp-2">
                          {article.category}
                        </span>
                      </div>
                    )}

                    <div className="p-5 pb-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                        <span className="font-semibold text-[#FACC15]">{article.source}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-stats tabular-nums">
                          {formatRelativeDate(article.publishedAt)}
                        </span>
                      </div>

                      <h3 className="mt-2 font-sans text-base font-bold leading-snug tracking-[-0.01em] text-white">
                        <a
                          href={article.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-[#FACC15] focus-visible:outline-2 focus-visible:outline-[#E11D48]"
                        >
                          {article.title}
                        </a>
                      </h3>

                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-zinc-400">
                        {article.summary}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-[#1D1F29] px-5 py-3">
                    <a
                      href={article.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-white transition-colors hover:text-[#E11D48]"
                    >
                      <span>Read Full Story</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
