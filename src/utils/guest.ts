import type {
  CuratorStatus,
  Game,
  GameComment,
  GameDetailResponse,
  GameSourceType,
  NewsResponse,
  RatingDistribution,
  Review,
} from '../types';

const DISPLAY_NAME_KEY = 'arcade_vault_display_name';

export function getStoredDisplayName(): string {
  try {
    return window.localStorage.getItem(DISPLAY_NAME_KEY)?.trim() || '';
  } catch {
    return '';
  }
}

export function saveStoredDisplayName(name: string): string {
  const cleaned = name.trim().slice(0, 40);
  try {
    if (cleaned) {
      window.localStorage.setItem(DISPLAY_NAME_KEY, cleaned);
    } else {
      window.localStorage.removeItem(DISPLAY_NAME_KEY);
    }
  } catch {
    // ignore storage errors
  }
  return cleaned;
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  idToken?: string | null,
  curatorToken?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (idToken) {
    headers.set('Authorization', `Bearer ${idToken}`);
  }
  if (curatorToken) {
    headers.set('x-curator-token', curatorToken);
  }

  const res = await fetch(url, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function syncAuthUserApi(
  idToken: string,
  displayName?: string
): Promise<{ uid: string; email: string; displayName: string; isCurator: boolean }> {
  const data = await apiRequest<{
    user: { uid: string; email: string; displayName: string; isCurator: boolean };
  }>(
    '/api/auth/sync',
    {
      method: 'POST',
      body: JSON.stringify({ displayName: displayName || '' }),
    },
    idToken
  );
  return data.user;
}

export async function fetchGames(idToken?: string | null): Promise<Game[]> {
  const data = await apiRequest<{ games: Game[] }>('/api/games', {}, idToken);
  return data.games;
}

export async function fetchGameDetail(
  gameId: string,
  idToken?: string | null
): Promise<GameDetailResponse> {
  return apiRequest<GameDetailResponse>(
    `/api/games/${encodeURIComponent(gameId)}`,
    {},
    idToken
  );
}

export async function createGameApi(
  payload: {
    title: string;
    genre: string;
    platform: string;
    releaseYear: number;
    summary: string;
    curatorNote: string;
    coverImage: string;
    sourceType: GameSourceType;
    submittedBy: string;
  },
  idToken: string,
  curatorToken?: string | null
): Promise<Game> {
  const data = await apiRequest<{ game: Game }>(
    '/api/games',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    idToken,
    curatorToken
  );
  return data.game;
}

export async function toggleVoteApi(
  gameId: string,
  displayName: string,
  idToken: string
): Promise<{ voted: boolean; game: Game }> {
  return apiRequest<{ voted: boolean; game: Game }>(
    `/api/games/${encodeURIComponent(gameId)}/vote`,
    {
      method: 'POST',
      body: JSON.stringify({ displayName }),
    },
    idToken
  );
}

export async function rateGameApi(
  gameId: string,
  stars: number,
  displayName: string,
  idToken: string
): Promise<{ game: Game; distribution: RatingDistribution[] }> {
  return apiRequest<{ game: Game; distribution: RatingDistribution[] }>(
    `/api/games/${encodeURIComponent(gameId)}/rate`,
    {
      method: 'POST',
      body: JSON.stringify({ stars, displayName }),
    },
    idToken
  );
}

export async function postReviewApi(
  gameId: string,
  payload: {
    authorName: string;
    stars: number;
    headline: string;
    body: string;
    pros: string;
  },
  idToken: string
): Promise<{ review: Review; game: Game; distribution: RatingDistribution[] }> {
  return apiRequest<{ review: Review; game: Game; distribution: RatingDistribution[] }>(
    `/api/games/${encodeURIComponent(gameId)}/reviews`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    idToken
  );
}

export async function postCommentApi(
  gameId: string,
  payload: {
    authorName: string;
    body: string;
    parentId?: string | null;
  },
  idToken: string
): Promise<{ comment: GameComment; game: Game }> {
  return apiRequest<{ comment: GameComment; game: Game }>(
    `/api/games/${encodeURIComponent(gameId)}/comments`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    idToken
  );
}

export async function fetchGamingNews(forceRefresh = false): Promise<NewsResponse> {
  const query = forceRefresh ? '?refresh=true' : '';
  return apiRequest<NewsResponse>(`/api/news${query}`);
}

export async function fetchCuratorStatus(
  idToken: string
): Promise<CuratorStatus & { isOwner?: boolean }> {
  return apiRequest<CuratorStatus & { isOwner?: boolean }>(
    '/api/curator/status',
    {},
    idToken
  );
}

export async function claimCuratorPasscodeApi(
  passcode: string,
  idToken: string
): Promise<string> {
  const data = await apiRequest<{ token: string }>(
    '/api/curator/claim',
    {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    },
    idToken
  );
  return data.token;
}

export async function verifyCuratorPasscodeApi(
  passcode: string,
  idToken: string
): Promise<string> {
  const data = await apiRequest<{ token: string }>(
    '/api/curator/verify',
    {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    },
    idToken
  );
  return data.token;
}

export function formatRelativeDate(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
