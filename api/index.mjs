var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/server/vercel.ts
import express2 from "express";

// src/server/app.ts
import "dotenv/config";
import express from "express";

// src/db/arcade.ts
import crypto from "node:crypto";
import { and, asc, desc, eq } from "drizzle-orm";

// src/db/index.ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// src/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  comments: () => comments,
  commentsRelations: () => commentsRelations,
  curatorSettings: () => curatorSettings,
  games: () => games,
  gamesRelations: () => gamesRelations,
  ratings: () => ratings,
  ratingsRelations: () => ratingsRelations,
  reviews: () => reviews,
  reviewsRelations: () => reviewsRelations,
  users: () => users,
  votes: () => votes,
  votesRelations: () => votesRelations
});
import { relations } from "drizzle-orm";
import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex
} from "drizzle-orm/pg-core";
var users = pgTable("users", {
  id: serial("id").primaryKey(),
  uid: text("uid").notNull().unique(),
  email: text("email").notNull(),
  displayName: text("display_name").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull()
});
var games = pgTable("games", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  genre: text("genre").notNull(),
  platform: text("platform").notNull(),
  releaseYear: integer("release_year").notNull(),
  summary: text("summary").notNull(),
  curatorNote: text("curator_note").notNull().default(""),
  coverImage: text("cover_image").notNull().default(""),
  sourceType: text("source_type").notNull(),
  submittedBy: text("submitted_by").notNull(),
  userUid: text("user_uid").notNull(),
  createdAt: text("created_at").notNull()
});
var votes = pgTable(
  "votes",
  {
    id: text("id").primaryKey(),
    gameId: text("game_id").notNull().references(() => games.id, { onDelete: "cascade" }),
    userUid: text("user_uid").notNull(),
    displayName: text("display_name").notNull(),
    createdAt: text("created_at").notNull()
  },
  (table) => [
    uniqueIndex("votes_game_user_uidx").on(table.gameId, table.userUid),
    index("idx_votes_game").on(table.gameId)
  ]
);
var ratings = pgTable(
  "ratings",
  {
    id: text("id").primaryKey(),
    gameId: text("game_id").notNull().references(() => games.id, { onDelete: "cascade" }),
    userUid: text("user_uid").notNull(),
    displayName: text("display_name").notNull(),
    stars: integer("stars").notNull(),
    updatedAt: text("updated_at").notNull()
  },
  (table) => [
    uniqueIndex("ratings_game_user_uidx").on(table.gameId, table.userUid),
    index("idx_ratings_game").on(table.gameId)
  ]
);
var reviews = pgTable(
  "reviews",
  {
    id: text("id").primaryKey(),
    gameId: text("game_id").notNull().references(() => games.id, { onDelete: "cascade" }),
    userUid: text("user_uid").notNull(),
    authorName: text("author_name").notNull(),
    stars: integer("stars").notNull(),
    headline: text("headline").notNull(),
    body: text("body").notNull(),
    pros: text("pros").notNull().default(""),
    createdAt: text("created_at").notNull()
  },
  (table) => [index("idx_reviews_game").on(table.gameId)]
);
var comments = pgTable(
  "comments",
  {
    id: text("id").primaryKey(),
    gameId: text("game_id").notNull().references(() => games.id, { onDelete: "cascade" }),
    parentId: text("parent_id"),
    userUid: text("user_uid").notNull(),
    authorName: text("author_name").notNull(),
    body: text("body").notNull(),
    createdAt: text("created_at").notNull()
  },
  (table) => [index("idx_comments_game").on(table.gameId)]
);
var curatorSettings = pgTable("curator_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull()
});
var gamesRelations = relations(games, ({ many }) => ({
  votes: many(votes),
  ratings: many(ratings),
  reviews: many(reviews),
  comments: many(comments)
}));
var votesRelations = relations(votes, ({ one }) => ({
  game: one(games, {
    fields: [votes.gameId],
    references: [games.id]
  })
}));
var ratingsRelations = relations(ratings, ({ one }) => ({
  game: one(games, {
    fields: [ratings.gameId],
    references: [games.id]
  })
}));
var reviewsRelations = relations(reviews, ({ one }) => ({
  game: one(games, {
    fields: [reviews.gameId],
    references: [games.id]
  })
}));
var commentsRelations = relations(comments, ({ one }) => ({
  game: one(games, {
    fields: [comments.gameId],
    references: [games.id]
  })
}));

// src/db/index.ts
var createPool = () => {
  if (!global._postgresPool) {
    const rawHost = process.env.SQL_HOST?.trim();
    const isSocketPath = Boolean(rawHost?.startsWith("/"));
    let host = rawHost;
    let port;
    if (rawHost && !isSocketPath) {
      const lastColon = rawHost.lastIndexOf(":");
      if (lastColon > 0) {
        const candidatePort = Number(rawHost.slice(lastColon + 1));
        if (Number.isInteger(candidatePort) && candidatePort > 0 && candidatePort <= 65535) {
          host = rawHost.slice(0, lastColon);
          port = candidatePort;
        }
      }
    }
    const isRemoteTcpHost = Boolean(host) && !isSocketPath && host !== "localhost" && host !== "127.0.0.1";
    global._postgresPool = new Pool({
      host,
      ...port ? { port } : {},
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      ...isRemoteTcpHost ? { ssl: { rejectUnauthorized: false } } : {},
      max: 10,
      connectionTimeoutMillis: 15e3
    });
    global._postgresPool.on("error", (err) => {
      console.error("Unexpected error on idle SQL pool client:", err);
    });
  }
  return global._postgresPool;
};
var pool = createPool();
var db = drizzle(pool, { schema: schema_exports });

// src/db/arcade.ts
var seedPromise = null;
async function ensureSeeded() {
  if (!seedPromise) {
    seedPromise = runSeedIfNeeded().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}
async function runSeedIfNeeded() {
  try {
    const existingFlag = await db.select({ value: curatorSettings.value }).from(curatorSettings).where(eq(curatorSettings.key, "catalog_16_migrated")).limit(1);
    if (existingFlag[0]?.value === "1") {
      return;
    }
    const now = Date.now();
    const isoAt = (minutesAgo) => new Date(now - minutesAgo * 6e4).toISOString();
    const seededGames = [
      {
        id: "minecraft",
        title: "Minecraft",
        genre: "Sandbox \xB7 Survival",
        platform: "PC \xB7 Console \xB7 Mobile",
        releaseYear: 2011,
        summary: "Build limitless worlds block by block, mine deep caverns for rare ore, and survive the night solo or with friends across infinite procedural realms.",
        curatorNote: "Timeless creative freedom. Whether grinding hardcore survival or engineering redstone contraptions, every session turns into a new story.",
        coverImage: "/assets/games/minecraft.jpg",
        sourceType: "curator",
        submittedBy: "k1ra.exe",
        votes: 42,
        ratings: [5, 5, 5, 5, 5, 4, 5, 5]
      },
      {
        id: "call-of-duty",
        title: "Call of Duty",
        genre: "FPS \xB7 Action",
        platform: "PC \xB7 PS5 \xB7 Xbox \xB7 Mobile",
        releaseYear: 2024,
        summary: "Fast-paced tactical gunplay across competitive multiplayer arenas, cinematic campaign missions, and high-stakes battle royale drop zones.",
        curatorNote: "Crisp weapon handling and nonstop adrenaline. Search & Destroy and Ranked lobbies never lose their competitive edge.",
        coverImage: "/assets/games/call-of-duty.jpg",
        sourceType: "curator",
        submittedBy: "k1ra.exe",
        votes: 38,
        ratings: [5, 5, 4, 5, 5, 4, 5]
      },
      {
        id: "fortnite",
        title: "Fortnite",
        genre: "Battle Royale \xB7 Action",
        platform: "PC \xB7 Console \xB7 Mobile",
        releaseYear: 2017,
        summary: "Drop onto an ever-evolving island, master Zero Build or classic building mechanics, and outlast 99 rivals with kinetic mobility and seasonal crossovers.",
        curatorNote: "Zero Build squads with friends is unmatched chaotic fun, and the constant map refreshes keep every season feeling brand new.",
        coverImage: "/assets/games/fortnite.jpg",
        sourceType: "curator",
        submittedBy: "k1ra.exe",
        votes: 35,
        ratings: [5, 4, 5, 5, 4, 5]
      },
      {
        id: "mobile-legends",
        title: "Mobile Legends",
        genre: "MOBA \xB7 Strategy",
        platform: "iOS \xB7 Android",
        releaseYear: 2016,
        summary: "Five-versus-five real-time MOBA clashes featuring rapid 10-second matchmaking, snappy lane rotations, and over a hundred distinct heroes.",
        curatorNote: "My go-to mobile competitive fix. Pulling off a clean late-game wipe in Mythic ranked feels electric every single time.",
        coverImage: "/assets/games/mobile-legends.jpg",
        sourceType: "curator",
        submittedBy: "k1ra.exe",
        votes: 32,
        ratings: [5, 5, 4, 5, 4, 5]
      },
      {
        id: "league-of-legends",
        title: "League of Legends",
        genre: "MOBA \xB7 Competitive",
        platform: "PC \xB7 macOS",
        releaseYear: 2009,
        summary: "Master one of 160+ champions on Summoner\u2019s Rift in deep five-on-five tactical warfare driven by wave control, objective timing, and teamfights.",
        curatorNote: "Unrivaled strategic depth. No other competitive game rewards macro awareness and mechanical outplays quite like Summoner\u2019s Rift.",
        coverImage: "/assets/games/league-of-legends.jpg",
        sourceType: "curator",
        submittedBy: "k1ra.exe",
        votes: 29,
        ratings: [5, 4, 5, 4, 5, 5]
      },
      {
        id: "roblox",
        title: "Roblox",
        genre: "Platform \xB7 Sandbox",
        platform: "PC \xB7 Console \xB7 Mobile",
        releaseYear: 2006,
        summary: "Explore millions of community-created worlds spanning obstacle courses, horror co-op, tycoons, and fast-paced shooters with seamless cross-play.",
        curatorNote: "An endless arcade inside one launcher\u2014there is always a wild new community experience blowing up every weekend.",
        coverImage: "/assets/games/roblox.jpg",
        sourceType: "community",
        submittedBy: "NadiaK",
        votes: 27,
        ratings: [5, 4, 5, 4, 5]
      },
      {
        id: "ea-sports",
        title: "EA Sports",
        genre: "Sports \xB7 Football",
        platform: "PC \xB7 PS5 \xB7 Xbox \xB7 Switch",
        releaseYear: 2024,
        summary: "Authentic stadium atmosphere, tactical Rush 5v5 matches, Ultimate Team squad building, and full club career progression on the virtual pitch.",
        curatorNote: "Couch co-op rivals and late-night Clubs sessions with the squad make EA Sports FC an undefeated staple.",
        coverImage: "/assets/games/ea-sports.jpg",
        sourceType: "curator",
        submittedBy: "k1ra.exe",
        votes: 25,
        ratings: [5, 4, 4, 5, 4]
      },
      {
        id: "efootball",
        title: "eFootball",
        genre: "Sports \xB7 Simulation",
        platform: "PC \xB7 PS5 \xB7 Xbox \xB7 Mobile",
        releaseYear: 2024,
        summary: "Sharp ball physics, responsive one-on-one dribbling duels, and cross-platform Dream Team competitions built around precision passing.",
        curatorNote: "The weight of through-balls and manual finishing in eFootball still delivers the purest on-pitch football feel.",
        coverImage: "/assets/games/efootball.jpg",
        sourceType: "community",
        submittedBy: "DevonR",
        votes: 23,
        ratings: [4, 5, 4, 5, 4]
      },
      {
        id: "free-fire",
        title: "Free Fire",
        genre: "Battle Royale \xB7 Survival",
        platform: "iOS \xB7 Android",
        releaseYear: 2017,
        summary: "Tight 10-minute 50-player survival drops and brisk 4v4 Clash Squad rounds designed for snappy gunplay and squad synergy on mobile.",
        curatorNote: "Built for instant action\u2014zero downtime between queues and clutch Clash Squad rounds that come down to the final wall.",
        coverImage: "/assets/games/free-fire.jpg",
        sourceType: "community",
        submittedBy: "Kaito99",
        votes: 21,
        ratings: [5, 4, 4, 5, 4]
      },
      {
        id: "need-for-speed",
        title: "Need for Speed",
        genre: "Racing \xB7 Street",
        platform: "PC \xB7 PS5 \xB7 Xbox",
        releaseYear: 2019,
        summary: "Push custom street builds through neon-lit midnight chases, risk everything in high-heat police pursuits, and dominate underground circuits.",
        curatorNote: "Pure nocturnal street-racing swagger. Dialing in twin-turbo builds and escaping Heat Level 5 chases never gets old.",
        coverImage: "/assets/games/need-for-speed.jpg",
        sourceType: "curator",
        submittedBy: "k1ra.exe",
        votes: 19,
        ratings: [5, 5, 4, 4, 5]
      },
      {
        id: "asphalt",
        title: "Asphalt",
        genre: "Arcade Racing",
        platform: "PC \xB7 Console \xB7 Mobile",
        releaseYear: 2024,
        summary: "Tear across breathtaking global tracks in hypercars, chaining nitro shockwaves, barrel rolls, and high-speed takedowns at 120fps.",
        curatorNote: "Over-the-top arcade velocity at its finest. Every nitro pulse and ramp spin feels ridiculously satisfying.",
        coverImage: "/assets/games/asphalt.jpg",
        sourceType: "curator",
        submittedBy: "k1ra.exe",
        votes: 17,
        ratings: [4, 5, 4, 5]
      },
      {
        id: "clash-of-clans",
        title: "Clash of Clans",
        genre: "Strategy \xB7 Base Builder",
        platform: "iOS \xB7 Android",
        releaseYear: 2012,
        summary: "Design impenetrable fortress layouts, upgrade troops and hero equipment, and coordinate precision Clan War raids with players worldwide.",
        curatorNote: "Over a decade later, planning a clean 3-star Clan War League attack with your clanmates is still peak mobile strategy.",
        coverImage: "/assets/games/clash-of-clans.jpg",
        sourceType: "community",
        submittedBy: "MarcusV",
        votes: 16,
        ratings: [5, 4, 5, 4]
      },
      {
        id: "among-us",
        title: "Among Us",
        genre: "Social Deduction \xB7 Party",
        platform: "PC \xB7 Console \xB7 Mobile",
        releaseYear: 2018,
        summary: "Complete shipboard tasks while unmasking shapeshifting Impostors through tense emergency meetings, alibis, and chaotic voice-chat debates.",
        curatorNote: "Still the undisputed king of friend-group betrayal nights. One suspicious vent timing ruins every alibi.",
        coverImage: "/assets/games/among-us.jpg",
        sourceType: "community",
        submittedBy: "ElenaV",
        votes: 15,
        ratings: [5, 4, 5, 4]
      },
      {
        id: "fall-guys",
        title: "Fall Guys",
        genre: "Party \xB7 Obstacle Royale",
        platform: "PC \xB7 Console \xB7 Mobile",
        releaseYear: 2020,
        summary: "Stumble, dive, and bounce through absurd physics-driven obstacle courses in colorful 32-player knockout rounds for the final Crown.",
        curatorNote: "Instant mood lifter. Nothing beats watching an entire lobby wipe out on the final spinning bar.",
        coverImage: "/assets/games/fall-guys.jpg",
        sourceType: "community",
        submittedBy: "SoraTech",
        votes: 13,
        ratings: [4, 5, 4, 4]
      },
      {
        id: "subway-surfers",
        title: "Subway Surfers",
        genre: "Endless Runner \xB7 Arcade",
        platform: "iOS \xB7 Android",
        releaseYear: 2012,
        summary: "Dash down bustling rail tracks, vault oncoming trains, hoverboard through neon cityscapes, and chase impossible high-score multipliers.",
        curatorNote: "Pure arcade reflexes. The ultimate pick-up-and-play score chaser whenever you have five minutes to spare.",
        coverImage: "/assets/games/subway-surfers.jpg",
        sourceType: "community",
        submittedBy: "TurboRex",
        votes: 11,
        ratings: [4, 5, 4]
      },
      {
        id: "candy-crush",
        title: "Candy Crush",
        genre: "Puzzle \xB7 Match-3",
        platform: "iOS \xB7 Android \xB7 Web",
        releaseYear: 2012,
        summary: "Chain color bombs, striped cascades, and wrapped combos across thousands of handcrafted puzzle boards with satisfying chain reactions.",
        curatorNote: "Deceptively clever puzzle pacing\u2014hitting a screen-clearing double color-bomb combo never loses its spark.",
        coverImage: "/assets/games/candy-crush.jpg",
        sourceType: "community",
        submittedBy: "Vesper",
        votes: 9,
        ratings: [4, 4, 5]
      }
    ];
    await db.transaction(async (tx) => {
      const checkAgain = await tx.select({ value: curatorSettings.value }).from(curatorSettings).where(eq(curatorSettings.key, "catalog_16_migrated")).limit(1);
      if (checkAgain[0]?.value === "1") {
        return;
      }
      const gameValues = seededGames.map((g, idx) => ({
        id: g.id,
        title: g.title,
        genre: g.genre,
        platform: g.platform,
        releaseYear: g.releaseYear,
        summary: g.summary,
        curatorNote: g.curatorNote,
        coverImage: g.coverImage,
        sourceType: g.sourceType,
        submittedBy: g.submittedBy,
        userUid: `seed_author_${idx}`,
        createdAt: isoAt(3600 - idx * 90)
      }));
      await tx.insert(games).values(gameValues).onConflictDoNothing();
      const voteValues = [];
      const ratingValues = [];
      for (const g of seededGames) {
        for (let v = 0; v < g.votes; v++) {
          voteValues.push({
            id: `seed-vote-${g.id}-${v}`,
            gameId: g.id,
            userUid: `seed_voter_${g.id}_${v}`,
            displayName: `Player${100 + v}`,
            createdAt: isoAt(2200 - v * 12)
          });
        }
        g.ratings.forEach((stars, rIdx) => {
          ratingValues.push({
            id: `seed-rating-${g.id}-${rIdx}`,
            gameId: g.id,
            userUid: `seed_rater_${g.id}_${rIdx}`,
            displayName: `Reviewer${rIdx + 1}`,
            stars,
            updatedAt: isoAt(1800 - rIdx * 20)
          });
        });
      }
      if (voteValues.length > 0) {
        await tx.insert(votes).values(voteValues).onConflictDoNothing();
      }
      if (ratingValues.length > 0) {
        await tx.insert(ratings).values(ratingValues).onConflictDoNothing();
      }
      await tx.insert(reviews).values([
        {
          id: "rev-mc-1",
          gameId: "minecraft",
          userUid: "seed_rev_1",
          authorName: "ElenaV",
          stars: 5,
          headline: "Infinite replayability across every playstyle",
          body: "Whether you spend a weekend wiring automatic farms or exploring deep dark cities with friends, nothing else matches Minecraft\u2019s creative sandbox magic.",
          pros: "Endless building \xB7 Cross-platform co-op \xB7 Timeless soundtrack",
          createdAt: isoAt(920)
        },
        {
          id: "rev-cod-1",
          gameId: "call-of-duty",
          userUid: "seed_rev_2",
          authorName: "Kaito99",
          stars: 5,
          headline: "Snappiest gunplay in the shooter space",
          body: "Movement responsiveness and gunsmith tuning make every Search & Destroy clutch feel intense from the opening round.",
          pros: "Crisp movement \xB7 Deep loadout tuning \xB7 Ranked play",
          createdAt: isoAt(710)
        },
        {
          id: "rev-ml-1",
          gameId: "mobile-legends",
          userUid: "seed_rev_3",
          authorName: "SoraTech",
          stars: 5,
          headline: "Fastest 5v5 MOBA matches on mobile",
          body: "Zero wasted time in queue, responsive joystick controls, and wild comeback potential around the late-game Lord fight.",
          pros: "Quick matchmaking \xB7 Smooth controls \xB7 Huge hero pool",
          createdAt: isoAt(540)
        },
        {
          id: "rev-nfs-1",
          gameId: "need-for-speed",
          userUid: "seed_rev_4",
          authorName: "TurboRex",
          stars: 5,
          headline: "Midnight chases with unmatched neon energy",
          body: "Dialing in custom wraps and escaping high-heat cops through Palm City at night still gets my heart racing.",
          pros: "Deep car customization \xB7 Intense police chases",
          createdAt: isoAt(410)
        },
        {
          id: "rev-lol-1",
          gameId: "league-of-legends",
          userUid: "seed_rev_5",
          authorName: "NadiaK",
          stars: 5,
          headline: "The deepest team strategy game on PC",
          body: "Every patch shifts the meta just enough to reward mastery while keeping Baron steals and teamfights unforgettable.",
          pros: "High skill ceiling \xB7 Iconic roster \xB7 Endless depth",
          createdAt: isoAt(320)
        }
      ]).onConflictDoNothing();
      await tx.insert(comments).values([
        {
          id: "cmt-mc-1",
          gameId: "minecraft",
          parentId: null,
          userUid: "seed_cmt_1",
          authorName: "Vesper",
          body: "Survival realm or creative megabuilds\u2014what are you grinding right now?",
          createdAt: isoAt(480)
        },
        {
          id: "cmt-mc-2",
          gameId: "minecraft",
          parentId: "cmt-mc-1",
          userUid: "seed_cmt_2",
          authorName: "ElenaV",
          body: "Hardcore survival with a coastal castle base and zero elytra until the Ender Dragon is down.",
          createdAt: isoAt(450)
        },
        {
          id: "cmt-fn-1",
          gameId: "fortnite",
          parentId: null,
          userUid: "seed_cmt_3",
          authorName: "Jaxen",
          body: "Zero Build Trios has been carrying our late-night squad sessions all month.",
          createdAt: isoAt(290)
        },
        {
          id: "cmt-au-1",
          gameId: "among-us",
          parentId: null,
          userUid: "seed_cmt_4",
          authorName: "DevonR",
          body: "10-player lobbies with Proximity Voice are still undefeated for pure comedy.",
          createdAt: isoAt(180)
        }
      ]).onConflictDoNothing();
      await tx.insert(curatorSettings).values({ key: "catalog_16_migrated", value: "1" }).onConflictDoUpdate({
        target: curatorSettings.key,
        set: { value: "1" }
      });
    });
  } catch (error) {
    console.error("Database seeding failed:", error);
    throw new Error("Failed to initialize arcade catalog.", { cause: error });
  }
}
async function listGames(viewerUid) {
  try {
    await ensureSeeded();
    const [gameRows, voteRows, ratingRows, reviewRows, commentRows] = await Promise.all([
      db.select().from(games),
      db.select({ gameId: votes.gameId, userUid: votes.userUid }).from(votes),
      db.select({ gameId: ratings.gameId, userUid: ratings.userUid, stars: ratings.stars }).from(ratings),
      db.select({ gameId: reviews.gameId }).from(reviews),
      db.select({ gameId: comments.gameId }).from(comments)
    ]);
    const voteCounts = /* @__PURE__ */ new Map();
    const votedGames = /* @__PURE__ */ new Set();
    for (const v of voteRows) {
      voteCounts.set(v.gameId, (voteCounts.get(v.gameId) ?? 0) + 1);
      if (viewerUid && v.userUid === viewerUid) {
        votedGames.add(v.gameId);
      }
    }
    const ratingSum = /* @__PURE__ */ new Map();
    const ratingCount = /* @__PURE__ */ new Map();
    const viewerRatingMap = /* @__PURE__ */ new Map();
    for (const r of ratingRows) {
      ratingSum.set(r.gameId, (ratingSum.get(r.gameId) ?? 0) + r.stars);
      ratingCount.set(r.gameId, (ratingCount.get(r.gameId) ?? 0) + 1);
      if (viewerUid && r.userUid === viewerUid) {
        viewerRatingMap.set(r.gameId, r.stars);
      }
    }
    const reviewCounts = /* @__PURE__ */ new Map();
    for (const rv of reviewRows) {
      reviewCounts.set(rv.gameId, (reviewCounts.get(rv.gameId) ?? 0) + 1);
    }
    const commentCounts = /* @__PURE__ */ new Map();
    for (const c of commentRows) {
      commentCounts.set(c.gameId, (commentCounts.get(c.gameId) ?? 0) + 1);
    }
    const mapped = gameRows.map((g) => {
      const rCount = ratingCount.get(g.id) ?? 0;
      const rSum = ratingSum.get(g.id) ?? 0;
      const avg = rCount > 0 ? Number((rSum / rCount).toFixed(1)) : 0;
      return {
        id: g.id,
        title: g.title,
        genre: g.genre,
        platform: g.platform,
        releaseYear: g.releaseYear,
        summary: g.summary,
        curatorNote: g.curatorNote,
        coverImage: g.coverImage,
        sourceType: g.sourceType === "curator" ? "curator" : "community",
        submittedBy: g.submittedBy,
        createdAt: g.createdAt,
        totalVotes: voteCounts.get(g.id) ?? 0,
        averageRating: avg,
        ratingCount: rCount,
        reviewCount: reviewCounts.get(g.id) ?? 0,
        commentCount: commentCounts.get(g.id) ?? 0,
        viewerHasVoted: votedGames.has(g.id),
        viewerRating: viewerRatingMap.get(g.id) ?? null
      };
    });
    mapped.sort((a, b) => {
      if (b.totalVotes !== a.totalVotes) return b.totalVotes - a.totalVotes;
      if (b.averageRating !== a.averageRating) return b.averageRating - a.averageRating;
      return b.createdAt.localeCompare(a.createdAt);
    });
    return mapped;
  } catch (error) {
    console.error("Failed to list games:", error);
    throw new Error("Unable to load games from database.", { cause: error });
  }
}
async function getGameById(gameId, viewerUid) {
  try {
    await ensureSeeded();
    const [gameRow] = await db.select().from(games).where(eq(games.id, gameId)).limit(1);
    if (!gameRow) {
      return null;
    }
    const [voteRows, ratingRows, reviewRows, commentRows] = await Promise.all([
      db.select({ userUid: votes.userUid }).from(votes).where(eq(votes.gameId, gameId)),
      db.select({ userUid: ratings.userUid, stars: ratings.stars }).from(ratings).where(eq(ratings.gameId, gameId)),
      db.select({ id: reviews.id }).from(reviews).where(eq(reviews.gameId, gameId)),
      db.select({ id: comments.id }).from(comments).where(eq(comments.gameId, gameId))
    ]);
    const rCount = ratingRows.length;
    const rSum = ratingRows.reduce((acc, row) => acc + row.stars, 0);
    const viewerVote = viewerUid ? voteRows.some((v) => v.userUid === viewerUid) : false;
    const viewerRateRow = viewerUid ? ratingRows.find((r) => r.userUid === viewerUid) : void 0;
    return {
      id: gameRow.id,
      title: gameRow.title,
      genre: gameRow.genre,
      platform: gameRow.platform,
      releaseYear: gameRow.releaseYear,
      summary: gameRow.summary,
      curatorNote: gameRow.curatorNote,
      coverImage: gameRow.coverImage,
      sourceType: gameRow.sourceType === "curator" ? "curator" : "community",
      submittedBy: gameRow.submittedBy,
      createdAt: gameRow.createdAt,
      totalVotes: voteRows.length,
      averageRating: rCount > 0 ? Number((rSum / rCount).toFixed(1)) : 0,
      ratingCount: rCount,
      reviewCount: reviewRows.length,
      commentCount: commentRows.length,
      viewerHasVoted: viewerVote,
      viewerRating: viewerRateRow ? viewerRateRow.stars : null
    };
  } catch (error) {
    console.error("Failed to get game by id:", error);
    throw new Error("Unable to load game details.", { cause: error });
  }
}
async function getGameDetail(gameId, viewerUid) {
  try {
    const game = await getGameById(gameId, viewerUid);
    if (!game) {
      return null;
    }
    const [reviewRows, commentRows, ratingRows] = await Promise.all([
      db.select({
        id: reviews.id,
        gameId: reviews.gameId,
        authorName: reviews.authorName,
        stars: reviews.stars,
        headline: reviews.headline,
        body: reviews.body,
        pros: reviews.pros,
        createdAt: reviews.createdAt
      }).from(reviews).where(eq(reviews.gameId, gameId)).orderBy(desc(reviews.createdAt)),
      db.select({
        id: comments.id,
        gameId: comments.gameId,
        parentId: comments.parentId,
        authorName: comments.authorName,
        body: comments.body,
        createdAt: comments.createdAt
      }).from(comments).where(eq(comments.gameId, gameId)).orderBy(asc(comments.createdAt)),
      db.select({ stars: ratings.stars }).from(ratings).where(eq(ratings.gameId, gameId))
    ]);
    const distMap = /* @__PURE__ */ new Map();
    for (const row of ratingRows) {
      distMap.set(row.stars, (distMap.get(row.stars) ?? 0) + 1);
    }
    const distribution = [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: distMap.get(stars) ?? 0
    }));
    return {
      game,
      reviews: reviewRows,
      comments: commentRows,
      distribution
    };
  } catch (error) {
    console.error("Failed to load game detail:", error);
    throw new Error("Unable to load game details.", { cause: error });
  }
}
async function createGame(input) {
  try {
    await ensureSeeded();
    const idBase = input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    const id = `${idBase || "game"}-${crypto.randomBytes(3).toString("hex")}`;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await db.transaction(async (tx) => {
      await tx.insert(games).values({
        id,
        title: input.title,
        genre: input.genre,
        platform: input.platform,
        releaseYear: input.releaseYear,
        summary: input.summary,
        curatorNote: input.curatorNote,
        coverImage: input.coverImage,
        sourceType: input.sourceType,
        submittedBy: input.submittedBy,
        userUid: input.userUid,
        createdAt: now
      });
      await tx.insert(votes).values({
        id: crypto.randomUUID(),
        gameId: id,
        userUid: input.userUid,
        displayName: input.submittedBy,
        createdAt: now
      });
    });
    const created = await getGameById(id, input.userUid);
    if (!created) {
      throw new Error("Failed to read created game");
    }
    return created;
  } catch (error) {
    console.error("Failed to create game:", error);
    throw new Error("Unable to save new game.", { cause: error });
  }
}
async function toggleVote(gameId, userUid, displayName) {
  try {
    await ensureSeeded();
    const [exists] = await db.select({ id: games.id }).from(games).where(eq(games.id, gameId)).limit(1);
    if (!exists) {
      return null;
    }
    const [existingVote] = await db.select({ id: votes.id }).from(votes).where(and(eq(votes.gameId, gameId), eq(votes.userUid, userUid))).limit(1);
    let voted = false;
    if (existingVote) {
      await db.delete(votes).where(eq(votes.id, existingVote.id));
      voted = false;
    } else {
      await db.insert(votes).values({
        id: crypto.randomUUID(),
        gameId,
        userUid,
        displayName,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      }).onConflictDoNothing();
      voted = true;
    }
    const game = await getGameById(gameId, userUid);
    if (!game) {
      return null;
    }
    return { voted, game };
  } catch (error) {
    console.error("Failed to toggle vote:", error);
    throw new Error("Unable to update vote.", { cause: error });
  }
}
async function upsertRating(gameId, userUid, displayName, stars) {
  try {
    await ensureSeeded();
    const [exists] = await db.select({ id: games.id }).from(games).where(eq(games.id, gameId)).limit(1);
    if (!exists) {
      return null;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await db.insert(ratings).values({
      id: crypto.randomUUID(),
      gameId,
      userUid,
      displayName,
      stars,
      updatedAt: now
    }).onConflictDoUpdate({
      target: [ratings.gameId, ratings.userUid],
      set: {
        stars,
        displayName,
        updatedAt: now
      }
    });
    const detail = await getGameDetail(gameId, userUid);
    if (!detail) {
      return null;
    }
    return { game: detail.game, distribution: detail.distribution };
  } catch (error) {
    console.error("Failed to upsert rating:", error);
    throw new Error("Unable to save star rating.", { cause: error });
  }
}
async function createReview(input) {
  try {
    await ensureSeeded();
    const [exists] = await db.select({ id: games.id }).from(games).where(eq(games.id, input.gameId)).limit(1);
    if (!exists) {
      return null;
    }
    const reviewId = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await db.transaction(async (tx) => {
      await tx.insert(reviews).values({
        id: reviewId,
        gameId: input.gameId,
        userUid: input.userUid,
        authorName: input.authorName,
        stars: input.stars,
        headline: input.headline,
        body: input.body,
        pros: input.pros,
        createdAt: now
      });
      await tx.insert(ratings).values({
        id: crypto.randomUUID(),
        gameId: input.gameId,
        userUid: input.userUid,
        displayName: input.authorName,
        stars: input.stars,
        updatedAt: now
      }).onConflictDoUpdate({
        target: [ratings.gameId, ratings.userUid],
        set: {
          stars: input.stars,
          displayName: input.authorName,
          updatedAt: now
        }
      });
    });
    const detail = await getGameDetail(input.gameId, input.userUid);
    const review = detail?.reviews.find((r) => r.id === reviewId);
    if (!detail || !review) {
      return null;
    }
    return { review, game: detail.game, distribution: detail.distribution };
  } catch (error) {
    console.error("Failed to create review:", error);
    throw new Error("Unable to publish review.", { cause: error });
  }
}
async function createComment(input) {
  try {
    await ensureSeeded();
    const [exists] = await db.select({ id: games.id }).from(games).where(eq(games.id, input.gameId)).limit(1);
    if (!exists) {
      return null;
    }
    if (input.parentId) {
      const [parent] = await db.select({ id: comments.id }).from(comments).where(and(eq(comments.id, input.parentId), eq(comments.gameId, input.gameId))).limit(1);
      if (!parent) {
        return null;
      }
    }
    const commentId = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString();
    await db.insert(comments).values({
      id: commentId,
      gameId: input.gameId,
      parentId: input.parentId,
      userUid: input.userUid,
      authorName: input.authorName,
      body: input.body,
      createdAt: now
    });
    const game = await getGameById(input.gameId, input.userUid);
    if (!game) {
      return null;
    }
    return {
      comment: {
        id: commentId,
        gameId: input.gameId,
        parentId: input.parentId,
        authorName: input.authorName,
        body: input.body,
        createdAt: now
      },
      game
    };
  } catch (error) {
    console.error("Failed to create comment:", error);
    throw new Error("Unable to post comment.", { cause: error });
  }
}
var SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
var OWNER_EMAIL = (process.env.CURATOR_EMAIL || "abdulmud2001@gmail.com").toLowerCase();
function isOwnerEmail(email) {
  if (!email) return false;
  return email.trim().toLowerCase() === OWNER_EMAIL;
}
async function getCuratorStatus() {
  try {
    const envConfigured = Boolean(
      process.env.CURATOR_PASSCODE && process.env.CURATOR_PASSCODE.trim().length > 0
    );
    const [row] = await db.select({ value: curatorSettings.value }).from(curatorSettings).where(eq(curatorSettings.key, "passcode_hash")).limit(1);
    return {
      envConfigured,
      claimed: Boolean(row?.value)
    };
  } catch (error) {
    console.error("Failed to fetch curator status:", error);
    throw new Error("Unable to check curator status.", { cause: error });
  }
}
function hashPasscode(passcode) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(passcode, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}
function verifyPasscodeHash(passcode, stored) {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  const expected = Buffer.from(hexHash, "hex");
  const actual = crypto.scryptSync(passcode, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}
async function claimCuratorPasscode(passcode) {
  try {
    const status = await getCuratorStatus();
    if (status.envConfigured || status.claimed) {
      return null;
    }
    const hashed = hashPasscode(passcode);
    const inserted = await db.insert(curatorSettings).values({ key: "passcode_hash", value: hashed }).onConflictDoNothing().returning();
    if (inserted.length === 0) {
      return null;
    }
    return issueCuratorToken();
  } catch (error) {
    console.error("Failed to claim curator passcode:", error);
    throw new Error("Unable to claim curator passcode.", { cause: error });
  }
}
async function verifyCuratorPasscode(passcode) {
  try {
    const envCode = process.env.CURATOR_PASSCODE?.trim();
    if (envCode && envCode.length > 0) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envCode);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        return issueCuratorToken();
      }
      return null;
    }
    const [row] = await db.select({ value: curatorSettings.value }).from(curatorSettings).where(eq(curatorSettings.key, "passcode_hash")).limit(1);
    if (!row?.value) {
      return null;
    }
    if (verifyPasscodeHash(passcode, row.value)) {
      return issueCuratorToken();
    }
    return null;
  } catch (error) {
    console.error("Failed to verify curator passcode:", error);
    throw new Error("Unable to verify curator passcode.", { cause: error });
  }
}
function issueCuratorToken() {
  const exp = Date.now() + 12 * 60 * 60 * 1e3;
  const payload = Buffer.from(JSON.stringify({ role: "curator", exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
function verifyCuratorToken(token) {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return decoded.role === "curator" && typeof decoded.exp === "number" && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

// src/db/users.ts
async function getOrCreateUser(uid, email, displayName = "") {
  try {
    const result = await db.insert(users).values({
      uid,
      email,
      displayName
    }).onConflictDoUpdate({
      target: users.uid,
      set: {
        email,
        ...displayName ? { displayName } : {}
      }
    }).returning();
    return result[0];
  } catch (error) {
    console.error("Failed to sync user record:", error);
    throw new Error("Unable to sync user profile.", { cause: error });
  }
}

// src/lib/firebase-admin.ts
import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

// firebase-applet-config.json
var firebase_applet_config_default = {
  projectId: "responsible-forest-68spf",
  appId: "1:990826503061:web:ac799658e8144d8871f49c",
  apiKey: "AIzaSyAdaF1DKbG3Sz2T72kukgulFvOY4IvE_eg",
  authDomain: "responsible-forest-68spf.firebaseapp.com",
  storageBucket: "responsible-forest-68spf.firebasestorage.app",
  messagingSenderId: "990826503061",
  measurementId: "",
  oAuthClientId: "990826503061-7vo87s80fcrqdtu26ll74nk28b5u2vck.apps.googleusercontent.com",
  recaptchaSiteKey: ""
};

// src/lib/firebase-admin.ts
if (!getApps().length) {
  initializeApp({
    projectId: firebase_applet_config_default.projectId
  });
}
var adminAuth = getAuth();

// src/middleware/auth.ts
var requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Sign in with Google to continue." });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: "Unauthorized: Missing token." });
    return;
  }
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    next();
  } catch (error) {
    console.error("Error verifying Firebase ID token:", error);
    res.status(401).json({ error: "Unauthorized: Invalid or expired session. Please sign in again." });
  }
};
var optionalAuth = async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) {
      try {
        req.user = await adminAuth.verifyIdToken(token);
      } catch {
        req.user = void 0;
      }
    }
  }
  next();
};

// src/server/newsProxy.ts
import { XMLParser } from "fast-xml-parser";
import crypto2 from "node:crypto";
var FEED_ALLOWLIST = [
  { name: "PC Gamer", url: "https://www.pcgamer.com/rss/", defaultCategory: "PC & Hardware" },
  { name: "Eurogamer", url: "https://www.eurogamer.net/feed", defaultCategory: "Industry" },
  { name: "Gematsu", url: "https://www.gematsu.com/feed", defaultCategory: "Releases" },
  { name: "GameSpot", url: "https://www.gamespot.com/feeds/mashup/", defaultCategory: "News & Features" },
  { name: "Rock Paper Shotgun", url: "https://www.rockpapershotgun.com/feed", defaultCategory: "Indie & PC" }
];
var parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true
});
var CACHE_TTL_MS = 10 * 60 * 1e3;
var MIN_REFRESH_GAP_MS = 8 * 1e3;
var cachedNews = null;
var lastFetchTs = 0;
function sanitizeHttpUrl(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}
function decodeAndStripHtml(raw) {
  if (typeof raw !== "string") return "";
  const noTags = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ");
  const decoded = noTags.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;|&rsquo;|&lsquo;/g, "'").replace(/&ldquo;|&rdquo;/g, '"').replace(/&mdash;/g, "\u2014").replace(/&ndash;/g, "\u2013").replace(/&hellip;/g, "...").replace(/&nbsp;/g, " ").replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
    const code = Number.parseInt(hex, 16);
    return Number.isFinite(code) && code > 31 ? String.fromCodePoint(code) : " ";
  }).replace(/&#(\d+);/g, (_m, dec) => {
    const code = Number(dec);
    return Number.isFinite(code) && code > 31 ? String.fromCodePoint(code) : " ";
  });
  return decoded.replace(/\s+/g, " ").trim();
}
function extractText(field) {
  if (typeof field === "string") return field;
  if (field && typeof field === "object") {
    const obj = field;
    if (typeof obj["#text"] === "string") return obj["#text"];
    if (typeof obj.__cdata === "string") return obj.__cdata;
  }
  return "";
}
function extractAtomLink(linkField) {
  if (typeof linkField === "string") return sanitizeHttpUrl(linkField);
  if (Array.isArray(linkField)) {
    const alternate = linkField.find(
      (item) => item && typeof item === "object" && item["@_rel"] === "alternate"
    );
    if (alternate && typeof alternate["@_href"] === "string") {
      return sanitizeHttpUrl(alternate["@_href"]);
    }
    for (const item of linkField) {
      if (item && typeof item === "object" && typeof item["@_href"] === "string") {
        const candidate = sanitizeHttpUrl(item["@_href"]);
        if (candidate) return candidate;
      }
    }
  }
  if (linkField && typeof linkField === "object") {
    const obj = linkField;
    if (typeof obj["@_href"] === "string") return sanitizeHttpUrl(obj["@_href"]);
  }
  return "";
}
function extractImageUrl(item, rawDesc) {
  const mediaContent = item["media:content"];
  if (mediaContent && typeof mediaContent === "object") {
    const mc = Array.isArray(mediaContent) ? mediaContent[0] : mediaContent;
    if (mc && typeof mc === "object" && typeof mc["@_url"] === "string") {
      const url = sanitizeHttpUrl(mc["@_url"]);
      if (url) return url;
    }
  }
  const mediaThumb = item["media:thumbnail"];
  if (mediaThumb && typeof mediaThumb === "object") {
    const mt = Array.isArray(mediaThumb) ? mediaThumb[0] : mediaThumb;
    if (mt && typeof mt === "object" && typeof mt["@_url"] === "string") {
      const url = sanitizeHttpUrl(mt["@_url"]);
      if (url) return url;
    }
  }
  const enclosure = item.enclosure;
  if (enclosure && typeof enclosure === "object") {
    const enc = Array.isArray(enclosure) ? enclosure[0] : enclosure;
    if (enc && typeof enc === "object") {
      const type = String(enc["@_type"] ?? "");
      if (!type || type.startsWith("image/")) {
        const url = sanitizeHttpUrl(enc["@_url"]);
        if (url) return url;
      }
    }
  }
  const imgMatch = rawDesc.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch?.[1]) {
    return sanitizeHttpUrl(imgMatch[1]);
  }
  return "";
}
function parseCategory(item, fallback) {
  const cat = item.category;
  if (typeof cat === "string") {
    const clean = decodeAndStripHtml(cat).slice(0, 32);
    return clean || fallback;
  }
  if (Array.isArray(cat) && cat.length > 0) {
    const first = cat[0];
    if (typeof first === "string") return decodeAndStripHtml(first).slice(0, 32) || fallback;
    if (first && typeof first === "object") {
      const label = extractText(first) || String(first["@_term"] ?? "");
      const clean = decodeAndStripHtml(label).slice(0, 32);
      if (clean) return clean;
    }
  }
  if (cat && typeof cat === "object") {
    const label = extractText(cat) || String(cat["@_term"] ?? "");
    const clean = decodeAndStripHtml(label).slice(0, 32);
    if (clean) return clean;
  }
  return fallback;
}
async function fetchSingleFeed(source) {
  const res = await fetch(source.url, {
    headers: {
      "User-Agent": "ArcadeVaultNewsReader/1.0 (+https://arcadevault.local)",
      Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9"
    },
    signal: AbortSignal.timeout(6500)
  });
  if (!res.ok) {
    throw new Error(`${source.name} returned HTTP ${res.status}`);
  }
  const xml = await res.text();
  const parsed = parser.parse(xml);
  let rawItems = [];
  const rss = parsed.rss;
  const channel = rss?.channel;
  if (channel?.item) {
    rawItems = Array.isArray(channel.item) ? channel.item : [channel.item];
  } else if (parsed.feed && typeof parsed.feed === "object") {
    const feed = parsed.feed;
    if (feed.entry) {
      rawItems = Array.isArray(feed.entry) ? feed.entry : [feed.entry];
    }
  }
  const articles = [];
  for (const item of rawItems.slice(0, 10)) {
    const title = decodeAndStripHtml(extractText(item.title));
    const link = sanitizeHttpUrl(extractText(item.link)) || extractAtomLink(item.link);
    if (!title || !link) continue;
    const rawBody = extractText(item.description) || extractText(item.summary) || extractText(item["content:encoded"]) || extractText(item.content);
    const plainSummary = decodeAndStripHtml(rawBody);
    const summary = plainSummary.length > 210 ? `${plainSummary.slice(0, 207).trim()}...` : plainSummary || "Read full story for details.";
    const dateStr = extractText(item.pubDate) || extractText(item.published) || extractText(item.updated);
    const parsedDate = dateStr ? new Date(dateStr) : /* @__PURE__ */ new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime()) ? (/* @__PURE__ */ new Date()).toISOString() : parsedDate.toISOString();
    const imageUrl = extractImageUrl(item, rawBody);
    const category = parseCategory(item, source.defaultCategory);
    articles.push({
      id: crypto2.createHash("sha1").update(`${source.name}:${link}`).digest("hex").slice(0, 16),
      title: title.slice(0, 180),
      link,
      source: source.name,
      category,
      publishedAt,
      summary,
      imageUrl
    });
  }
  return articles;
}
async function getGamingNews(forceRefresh = false) {
  const now = Date.now();
  if (cachedNews && !forceRefresh && now - lastFetchTs < CACHE_TTL_MS) {
    return { ...cachedNews, fromCache: true };
  }
  if (cachedNews && forceRefresh && now - lastFetchTs < MIN_REFRESH_GAP_MS) {
    return { ...cachedNews, fromCache: true };
  }
  const results = await Promise.allSettled(FEED_ALLOWLIST.map((src) => fetchSingleFeed(src)));
  const merged = [];
  const activeSources = [];
  const failedSources = [];
  results.forEach((result, idx) => {
    const sourceName = FEED_ALLOWLIST[idx].name;
    if (result.status === "fulfilled" && result.value.length > 0) {
      merged.push(...result.value);
      activeSources.push(sourceName);
    } else {
      failedSources.push(sourceName);
    }
  });
  if (merged.length === 0 && cachedNews) {
    return {
      ...cachedNews,
      fromCache: true,
      partialError: "Live feeds could not be reached right now. Showing recently cached headlines."
    };
  }
  const seenLinks = /* @__PURE__ */ new Set();
  const uniqueArticles = merged.filter((a) => {
    if (seenLinks.has(a.link)) return false;
    seenLinks.add(a.link);
    return true;
  }).sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()).slice(0, 36);
  const response = {
    articles: uniqueArticles,
    fetchedAt: new Date(now).toISOString(),
    sources: activeSources,
    fromCache: false,
    ...failedSources.length > 0 && uniqueArticles.length > 0 ? { partialError: `Some feeds timed out (${failedSources.join(", ")})` } : {},
    ...uniqueArticles.length === 0 ? { partialError: "Upstream gaming RSS feeds are currently unreachable from this network." } : {}
  };
  if (uniqueArticles.length > 0) {
    cachedNews = response;
    lastFetchTs = now;
  }
  return response;
}

// src/server/app.ts
function cleanText(val, maxLen) {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}
function validateCoverImage(raw) {
  const val = cleanText(raw, 500);
  if (!val) return "";
  if (val.startsWith("/src/assets/images/") || val.startsWith("/assets/games/")) {
    return val;
  }
  try {
    const u = new URL(val);
    if (u.protocol === "https:" || u.protocol === "http:") {
      return u.toString();
    }
  } catch {
    return "";
  }
  return "";
}
function getCuratorHeaderToken(req) {
  const raw = req.header("x-curator-token");
  return raw ? raw.trim() : void 0;
}
function createApiApp() {
  const app = express();
  app.use(express.json({ limit: "256kb" }));
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.post("/api/auth/sync", requireAuth, async (req, res) => {
    try {
      const uid = req.user.uid;
      const email = req.user.email || "";
      const displayName = cleanText(req.body?.displayName, 40) || cleanText(req.user.name, 40) || (email ? email.split("@")[0] : "Player");
      const user = await getOrCreateUser(uid, email, displayName);
      res.json({
        user: {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          isCurator: isOwnerEmail(email)
        }
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to sync account";
      res.status(500).json({ error: message });
    }
  });
  app.get("/api/curator/status", requireAuth, async (req, res) => {
    try {
      const status = await getCuratorStatus();
      res.json({
        ...status,
        isOwner: isOwnerEmail(req.user?.email)
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to check curator status";
      res.status(500).json({ error: message });
    }
  });
  app.post("/api/curator/claim", requireAuth, async (req, res) => {
    try {
      const passcode = cleanText(req.body?.passcode, 64);
      if (passcode.length < 4) {
        res.status(400).json({ error: "Passcode must be at least 4 characters." });
        return;
      }
      const token = await claimCuratorPasscode(passcode);
      if (!token) {
        res.status(409).json({ error: "Curator passcode is already configured." });
        return;
      }
      res.json({ token });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to claim curator passcode";
      res.status(500).json({ error: message });
    }
  });
  app.post("/api/curator/verify", requireAuth, async (req, res) => {
    try {
      const passcode = cleanText(req.body?.passcode, 64);
      if (!passcode) {
        res.status(400).json({ error: "Passcode is required." });
        return;
      }
      const token = await verifyCuratorPasscode(passcode);
      if (!token) {
        res.status(401).json({ error: "Invalid curator passcode." });
        return;
      }
      res.json({ token });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to verify curator passcode";
      res.status(500).json({ error: message });
    }
  });
  app.get("/api/games", optionalAuth, async (req, res) => {
    try {
      const games2 = await listGames(req.user?.uid);
      res.json({ games: games2 });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load games";
      res.status(500).json({ error: message });
    }
  });
  app.get("/api/games/:id", optionalAuth, async (req, res) => {
    try {
      const gameId = cleanText(req.params.id, 80);
      const detail = await getGameDetail(gameId, req.user?.uid);
      if (!detail) {
        res.status(404).json({ error: "Game not found." });
        return;
      }
      res.json(detail);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load game details";
      res.status(500).json({ error: message });
    }
  });
  app.post("/api/games", requireAuth, async (req, res) => {
    try {
      const userUid = req.user.uid;
      const email = req.user.email || "";
      const title = cleanText(req.body?.title, 100);
      const genre = cleanText(req.body?.genre, 48);
      const platform = cleanText(req.body?.platform, 64);
      const releaseYearRaw = Number(req.body?.releaseYear);
      const summary = cleanText(req.body?.summary, 600);
      const curatorNote = cleanText(req.body?.curatorNote, 500);
      const submittedBy = cleanText(req.body?.submittedBy, 40) || cleanText(req.user.name, 40) || "Player";
      const coverImage = validateCoverImage(req.body?.coverImage);
      const requestedSource = req.body?.sourceType === "curator" ? "curator" : "community";
      if (title.length < 2 || genre.length < 2 || platform.length < 2 || summary.length < 10) {
        res.status(400).json({ error: "Please provide a valid title, genre, platform, and summary." });
        return;
      }
      const currentYear = (/* @__PURE__ */ new Date()).getFullYear() + 2;
      const releaseYear = Number.isInteger(releaseYearRaw) && releaseYearRaw >= 1972 && releaseYearRaw <= currentYear ? releaseYearRaw : (/* @__PURE__ */ new Date()).getFullYear();
      if (requestedSource === "curator") {
        const curatorToken = getCuratorHeaderToken(req);
        if (!isOwnerEmail(email) && !verifyCuratorToken(curatorToken)) {
          res.status(403).json({ error: "Curator unlock required to publish to My Picks." });
          return;
        }
      }
      await getOrCreateUser(userUid, email, submittedBy);
      const game = await createGame({
        title,
        genre,
        platform,
        releaseYear,
        summary,
        curatorNote,
        coverImage,
        sourceType: requestedSource,
        submittedBy: requestedSource === "curator" ? "k1ra.exe" : submittedBy,
        userUid
      });
      res.status(201).json({ game });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to save game";
      res.status(500).json({ error: message });
    }
  });
  app.post("/api/games/:id/vote", requireAuth, async (req, res) => {
    try {
      const userUid = req.user.uid;
      const email = req.user.email || "";
      const gameId = cleanText(req.params.id, 80);
      const displayName = cleanText(req.body?.displayName, 40) || cleanText(req.user.name, 40) || "Player";
      await getOrCreateUser(userUid, email, displayName);
      const result = await toggleVote(gameId, userUid, displayName);
      if (!result) {
        res.status(404).json({ error: "Game not found." });
        return;
      }
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to update vote";
      res.status(500).json({ error: message });
    }
  });
  app.post("/api/games/:id/rate", requireAuth, async (req, res) => {
    try {
      const userUid = req.user.uid;
      const email = req.user.email || "";
      const gameId = cleanText(req.params.id, 80);
      const displayName = cleanText(req.body?.displayName, 40) || cleanText(req.user.name, 40) || "Player";
      const stars = Number(req.body?.stars);
      if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
        res.status(400).json({ error: "Rating must be an integer between 1 and 5." });
        return;
      }
      await getOrCreateUser(userUid, email, displayName);
      const result = await upsertRating(gameId, userUid, displayName, stars);
      if (!result) {
        res.status(404).json({ error: "Game not found." });
        return;
      }
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to save rating";
      res.status(500).json({ error: message });
    }
  });
  app.post("/api/games/:id/reviews", requireAuth, async (req, res) => {
    try {
      const userUid = req.user.uid;
      const email = req.user.email || "";
      const gameId = cleanText(req.params.id, 80);
      const authorName = cleanText(req.body?.authorName, 40) || cleanText(req.user.name, 40) || "Player";
      const stars = Number(req.body?.stars);
      const headline = cleanText(req.body?.headline, 120);
      const body = cleanText(req.body?.body, 2e3);
      const pros = cleanText(req.body?.pros, 200);
      if (!authorName || headline.length < 3 || body.length < 10) {
        res.status(400).json({ error: "Display name, headline, and review body are required." });
        return;
      }
      if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
        res.status(400).json({ error: "Review star rating must be between 1 and 5." });
        return;
      }
      await getOrCreateUser(userUid, email, authorName);
      const result = await createReview({
        gameId,
        userUid,
        authorName,
        stars,
        headline,
        body,
        pros
      });
      if (!result) {
        res.status(404).json({ error: "Game not found." });
        return;
      }
      res.status(201).json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to publish review";
      res.status(500).json({ error: message });
    }
  });
  app.post("/api/games/:id/comments", requireAuth, async (req, res) => {
    try {
      const userUid = req.user.uid;
      const email = req.user.email || "";
      const gameId = cleanText(req.params.id, 80);
      const authorName = cleanText(req.body?.authorName, 40) || cleanText(req.user.name, 40) || "Player";
      const body = cleanText(req.body?.body, 1e3);
      const parentId = req.body?.parentId ? cleanText(req.body.parentId, 80) : null;
      if (!authorName || body.length < 2) {
        res.status(400).json({ error: "Display name and comment text are required." });
        return;
      }
      await getOrCreateUser(userUid, email, authorName);
      const result = await createComment({
        gameId,
        parentId,
        userUid,
        authorName,
        body
      });
      if (!result) {
        res.status(404).json({ error: "Game or parent comment not found." });
        return;
      }
      res.status(201).json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to post comment";
      res.status(500).json({ error: message });
    }
  });
  app.get("/api/news", async (req, res) => {
    try {
      const forceRefresh = req.query.refresh === "true";
      const data = await getGamingNews(forceRefresh);
      res.json(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load gaming news";
      res.status(502).json({
        error: message,
        articles: [],
        sources: [],
        fetchedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
  });
  return app;
}

// src/server/vercel.ts
var apiApp = createApiApp();
var vercelApp = express2();
vercelApp.use((req, _res, next) => {
  const rawPath = req.query?.__vercel_path;
  const pathSegment = Array.isArray(rawPath) ? rawPath[0] : rawPath;
  if (typeof pathSegment === "string" && pathSegment.length > 0) {
    const parsed = new URL(req.url || "/", "http://localhost");
    parsed.searchParams.delete("__vercel_path");
    const remainingQuery = parsed.searchParams.toString();
    const cleaned = pathSegment.startsWith("/") ? pathSegment.slice(1) : pathSegment;
    req.url = `/api/${cleaned}${remainingQuery ? `?${remainingQuery}` : ""}`;
  }
  next();
});
vercelApp.use(apiApp);
var vercel_default = vercelApp;
export {
  vercel_default as default
};
