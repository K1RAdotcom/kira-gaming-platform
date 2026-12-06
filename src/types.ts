export type GameSourceType = 'curator' | 'community';

export interface Game {
  id: string;
  title: string;
  genre: string;
  platform: string;
  releaseYear: number;
  summary: string;
  curatorNote: string;
  coverImage: string;
  sourceType: GameSourceType;
  submittedBy: string;
  createdAt: string;
  totalVotes: number;
  averageRating: number;
  ratingCount: number;
  reviewCount: number;
  commentCount: number;
  viewerHasVoted: boolean;
  viewerRating: number | null;
}

export interface Review {
  id: string;
  gameId: string;
  authorName: string;
  stars: number;
  headline: string;
  body: string;
  pros: string;
  createdAt: string;
}

export interface GameComment {
  id: string;
  gameId: string;
  parentId: string | null;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface RatingDistribution {
  stars: number;
  count: number;
}

export interface GameDetailResponse {
  game: Game;
  reviews: Review[];
  comments: GameComment[];
  distribution: RatingDistribution[];
}

export interface NewsArticle {
  id: string;
  title: string;
  link: string;
  source: string;
  category: string;
  publishedAt: string;
  summary: string;
  imageUrl: string;
}

export interface NewsResponse {
  articles: NewsArticle[];
  fetchedAt: string;
  sources: string[];
  fromCache: boolean;
  partialError?: string;
}

export interface CuratorStatus {
  envConfigured: boolean;
  claimed: boolean;
}
