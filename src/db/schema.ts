import { relations } from 'drizzle-orm';
import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const games = pgTable('games', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  genre: text('genre').notNull(),
  platform: text('platform').notNull(),
  releaseYear: integer('release_year').notNull(),
  summary: text('summary').notNull(),
  curatorNote: text('curator_note').notNull().default(''),
  coverImage: text('cover_image').notNull().default(''),
  sourceType: text('source_type').notNull(),
  submittedBy: text('submitted_by').notNull(),
  userUid: text('user_uid').notNull(),
  createdAt: text('created_at').notNull(),
});

export const votes = pgTable(
  'votes',
  {
    id: text('id').primaryKey(),
    gameId: text('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    userUid: text('user_uid').notNull(),
    displayName: text('display_name').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [
    uniqueIndex('votes_game_user_uidx').on(table.gameId, table.userUid),
    index('idx_votes_game').on(table.gameId),
  ]
);

export const ratings = pgTable(
  'ratings',
  {
    id: text('id').primaryKey(),
    gameId: text('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    userUid: text('user_uid').notNull(),
    displayName: text('display_name').notNull(),
    stars: integer('stars').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('ratings_game_user_uidx').on(table.gameId, table.userUid),
    index('idx_ratings_game').on(table.gameId),
  ]
);

export const reviews = pgTable(
  'reviews',
  {
    id: text('id').primaryKey(),
    gameId: text('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    userUid: text('user_uid').notNull(),
    authorName: text('author_name').notNull(),
    stars: integer('stars').notNull(),
    headline: text('headline').notNull(),
    body: text('body').notNull(),
    pros: text('pros').notNull().default(''),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_reviews_game').on(table.gameId)]
);

export const comments = pgTable(
  'comments',
  {
    id: text('id').primaryKey(),
    gameId: text('game_id')
      .notNull()
      .references(() => games.id, { onDelete: 'cascade' }),
    parentId: text('parent_id'),
    userUid: text('user_uid').notNull(),
    authorName: text('author_name').notNull(),
    body: text('body').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('idx_comments_game').on(table.gameId)]
);

export const curatorSettings = pgTable('curator_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export const gamesRelations = relations(games, ({ many }) => ({
  votes: many(votes),
  ratings: many(ratings),
  reviews: many(reviews),
  comments: many(comments),
}));

export const votesRelations = relations(votes, ({ one }) => ({
  game: one(games, {
    fields: [votes.gameId],
    references: [games.id],
  }),
}));

export const ratingsRelations = relations(ratings, ({ one }) => ({
  game: one(games, {
    fields: [ratings.gameId],
    references: [games.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  game: one(games, {
    fields: [reviews.gameId],
    references: [games.id],
  }),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  game: one(games, {
    fields: [comments.gameId],
    references: [games.id],
  }),
}));
