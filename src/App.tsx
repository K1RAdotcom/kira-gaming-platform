import { useCallback, useEffect, useMemo, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { CoverflowStage } from './components/CoverflowStage';
import { GameDetailModal } from './components/GameDetailModal';
import { GamesSection } from './components/GamesSection';
import { GuestNameModal } from './components/GuestNameModal';
import { HeroSection } from './components/HeroSection';
import { Navbar, type ActiveSection } from './components/Navbar';
import { NewsSection } from './components/NewsSection';
import { RankingsSection } from './components/RankingsSection';
import { SubmitGameModal } from './components/SubmitGameModal';
import { useAuth } from './context/AuthContext';
import type { Game, NewsArticle } from './types';
import {
  fetchGames,
  fetchGamingNews,
  getStoredDisplayName,
  saveStoredDisplayName,
  toggleVoteApi,
} from './utils/guest';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'error';
}

function sortGamesByRank(list: Game[]): Game[] {
  return [...list].sort((a, b) => {
    if (b.totalVotes !== a.totalVotes) return b.totalVotes - a.totalVotes;
    if (b.averageRating !== a.averageRating) return b.averageRating - a.averageRating;
    return a.title.localeCompare(b.title);
  });
}

export default function App() {
  const { user, idToken, isOwner, signInWithGoogle, signOutUser, getFreshToken } = useAuth();

  const [activeSection, setActiveSection] = useState<ActiveSection>('home');
  const [games, setGames] = useState<Game[]>([]);
  const [gamesLoading, setGamesLoading] = useState(true);
  const [gamesError, setGamesError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [newsArticles, setNewsArticles] = useState<NewsArticle[]>([]);
  const [newsSources, setNewsSources] = useState<string[]>([]);
  const [newsFetchedAt, setNewsFetchedAt] = useState('');
  const [newsLoading, setNewsLoading] = useState(true);
  const [newsRefreshing, setNewsRefreshing] = useState(false);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [newsPartialError, setNewsPartialError] = useState<string | undefined>(undefined);

  const [displayName, setDisplayName] = useState<string>(() => getStoredDisplayName());
  const [curatorToken, setCuratorToken] = useState<string | null>(null);

  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [nameModalOpen, setNameModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    if (!displayName && user?.displayName) {
      const saved = saveStoredDisplayName(user.displayName);
      setDisplayName(saved);
    }
  }, [user, displayName]);

  const notify = useCallback((text: string, tone: 'info' | 'error' = 'info') => {
    const id = Date.now();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  const loadGames = useCallback(
    async (token?: string | null) => {
      setGamesLoading(true);
      setGamesError(null);
      try {
        const list = await fetchGames(token);
        setGames(sortGamesByRank(list));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to load games';
        setGamesError(msg);
        notify(msg, 'error');
      } finally {
        setGamesLoading(false);
      }
    },
    [notify]
  );

  const loadNews = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) {
        setNewsRefreshing(true);
      } else {
        setNewsLoading(true);
      }
      setNewsError(null);

      try {
        const res = await fetchGamingNews(forceRefresh);
        setNewsArticles(res.articles);
        setNewsSources(res.sources);
        setNewsFetchedAt(res.fetchedAt);
        setNewsPartialError(res.partialError);
        if (forceRefresh) {
          notify('Gaming news feed refreshed');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to load gaming news';
        setNewsError(msg);
        if (forceRefresh) {
          notify(msg, 'error');
        }
      } finally {
        setNewsLoading(false);
        setNewsRefreshing(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    void loadGames(idToken);
  }, [loadGames, idToken]);

  useEffect(() => {
    void loadNews(false);
  }, [loadNews]);

  const handleUpdateDisplayName = useCallback((name: string) => {
    const saved = saveStoredDisplayName(name);
    setDisplayName(saved);
  }, []);

  const handleSignIn = useCallback(async (): Promise<string | null> => {
    try {
      const token = await signInWithGoogle();
      notify('Signed in with Google');
      return token;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed';
      notify(msg, 'error');
      return null;
    }
  }, [signInWithGoogle, notify]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutUser();
      setCuratorToken(null);
      notify('Signed out');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to sign out', 'error');
    }
  }, [signOutUser, notify]);

  const handleVote = useCallback(
    async (gameId: string) => {
      const target = games.find((g) => g.id === gameId);
      if (!target) return;

      let token = await getFreshToken();
      if (!token) {
        token = await handleSignIn();
        if (!token) return;
      }

      const optimisticVoted = !target.viewerHasVoted;
      const optimisticDelta = optimisticVoted ? 1 : -1;

      setGames((prev) =>
        sortGamesByRank(
          prev.map((g) =>
            g.id === gameId
              ? {
                  ...g,
                  viewerHasVoted: optimisticVoted,
                  totalVotes: Math.max(0, g.totalVotes + optimisticDelta),
                }
              : g
          )
        )
      );

      try {
        const res = await toggleVoteApi(
          gameId,
          displayName || user?.displayName || 'Player',
          token
        );
        setGames((prev) =>
          sortGamesByRank(prev.map((g) => (g.id === gameId ? res.game : g)))
        );
        notify(res.voted ? `Voted for ${res.game.title}` : `Removed vote for ${res.game.title}`);
      } catch (err) {
        setGames((prev) =>
          sortGamesByRank(prev.map((g) => (g.id === gameId ? target : g)))
        );
        notify(err instanceof Error ? err.message : 'Unable to update vote', 'error');
      }
    },
    [games, displayName, user, getFreshToken, handleSignIn, notify]
  );

  const handleGameUpdated = useCallback((updated: Game) => {
    setGames((prev) => sortGamesByRank(prev.map((g) => (g.id === updated.id ? updated : g))));
  }, []);

  const handleGameCreated = useCallback((created: Game) => {
    setGames((prev) => sortGamesByRank([created, ...prev]));
    setActiveSection('all-games');
  }, []);

  const stats = useMemo(() => {
    const totalVotes = games.reduce((sum, g) => sum + g.totalVotes, 0);
    const totalReviews = games.reduce((sum, g) => sum + g.reviewCount, 0);
    return {
      totalGames: games.length,
      totalVotes,
      totalReviews,
    };
  }, [games]);

  const selectedGameRank = useMemo(() => {
    if (!selectedGameId) return 1;
    const idx = games.findIndex((g) => g.id === selectedGameId);
    return idx >= 0 ? idx + 1 : 1;
  }, [games, selectedGameId]);

  const handleSelectSection = (section: ActiveSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div id="top" className="flex min-h-screen flex-col overflow-x-clip bg-[#08080A] text-[#FAFAFA]">
      <Navbar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        topGames={games}
        displayName={displayName || user?.displayName || ''}
        userEmail={user?.email || null}
        isSignedIn={Boolean(user)}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        onEditDisplayName={() => setNameModalOpen(true)}
        onInspectGame={(id) => setSelectedGameId(id)}
        onOpenSubmit={() => setSubmitOpen(true)}
      />

      <main className="flex-1">
        {activeSection === 'home' && (
          <>
            <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
              <HeroSection
                totalGames={stats.totalGames}
                totalVotes={stats.totalVotes}
                totalReviews={stats.totalReviews}
                onJumpToRankings={() => handleSelectSection('rankings')}
                onOpenSubmit={() => setSubmitOpen(true)}
              />
            </div>
            <CoverflowStage
              games={games}
              loading={gamesLoading}
              error={gamesError}
              onRetry={() => void loadGames(idToken)}
              onVote={handleVote}
              onSelectGame={(id) => setSelectedGameId(id)}
            />
            <AboutSection
              onOpenSubmit={() => setSubmitOpen(true)}
              onExploreGames={() => handleSelectSection('all-games')}
            />
          </>
        )}

        {activeSection !== 'home' && (
          <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            {activeSection === 'all-games' && (
              <GamesSection
                games={games}
                loading={gamesLoading}
                error={gamesError}
                onRetry={() => void loadGames(idToken)}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onVote={handleVote}
                onSelectGame={(id) => setSelectedGameId(id)}
                onOpenSubmit={() => setSubmitOpen(true)}
              />
            )}

            {activeSection === 'rankings' && (
              <RankingsSection
                games={games}
                loading={gamesLoading}
                error={gamesError}
                onRetry={() => void loadGames(idToken)}
                onVote={handleVote}
                onSelectGame={(id) => setSelectedGameId(id)}
              />
            )}

            {activeSection === 'news' && (
              <NewsSection
                articles={newsArticles}
                sources={newsSources}
                fetchedAt={newsFetchedAt}
                loading={newsLoading}
                refreshing={newsRefreshing}
                error={newsError}
                partialError={newsPartialError}
                onRefresh={() => void loadNews(true)}
              />
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-[#1F212B] bg-[#08080A]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 py-5 text-xs text-zinc-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="font-hero tracking-[-0.03em] text-white">
              k1ra.exe <span className="text-[#E11D48]">arcade</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Curated Games, Live Rankings & Industry News</span>
          </div>
          <div className="font-nav flex items-center gap-5 font-bold uppercase tracking-wide">
            <button
              type="button"
              onClick={() => handleSelectSection('home')}
              className="hover:text-white"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleSelectSection('all-games')}
              className="hover:text-white"
            >
              All Games
            </button>
            <button
              type="button"
              onClick={() => handleSelectSection('rankings')}
              className="hover:text-white"
            >
              Rankings
            </button>
            <button
              type="button"
              onClick={() => handleSelectSection('news')}
              className="hover:text-white"
            >
              Gaming News
            </button>
          </div>
        </div>
      </footer>

      {selectedGameId && (
        <GameDetailModal
          gameId={selectedGameId}
          rank={selectedGameRank}
          displayName={displayName || user?.displayName || ''}
          idToken={idToken}
          isSignedIn={Boolean(user)}
          onSignIn={handleSignIn}
          getFreshToken={getFreshToken}
          onUpdateDisplayName={handleUpdateDisplayName}
          onVote={handleVote}
          onGameUpdated={handleGameUpdated}
          onNotify={notify}
          onClose={() => setSelectedGameId(null)}
        />
      )}

      {submitOpen && (
        <SubmitGameModal
          displayName={displayName || user?.displayName || ''}
          curatorToken={curatorToken}
          isSignedIn={Boolean(user)}
          isOwner={isOwner}
          onSignIn={handleSignIn}
          getFreshToken={getFreshToken}
          onSetCuratorToken={setCuratorToken}
          onUpdateDisplayName={handleUpdateDisplayName}
          onGameCreated={handleGameCreated}
          onNotify={notify}
          onClose={() => setSubmitOpen(false)}
        />
      )}

      {nameModalOpen && (
        <GuestNameModal
          currentName={displayName || user?.displayName || ''}
          onSave={(name) => {
            handleUpdateDisplayName(name);
            notify(`Display name set to ${name}`);
          }}
          onClose={() => setNameModalOpen(false)}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 rounded-lg border px-4 py-2.5 text-xs font-semibold shadow-xl ${
            toast.tone === 'error'
              ? 'border-[#E11D48] bg-[#210A10] text-white'
              : 'border-[#FACC15]/50 bg-[#121318] text-white'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
