import crypto from 'node:crypto';
import { and, asc, desc, eq } from 'drizzle-orm';
import type {
  Game,
  GameComment,
  GameDetailResponse,
  GameSourceType,
  RatingDistribution,
  Review,
} from '../types.ts';
import { db } from './index.ts';
import {
  comments,
  curatorSettings,
  games,
  ratings,
  reviews,
  votes,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeedIfNeeded().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeedIfNeeded(): Promise<void> {
  try {
    const existingFlag = await db
      .select({ value: curatorSettings.value })
      .from(curatorSettings)
      .where(eq(curatorSettings.key, 'catalog_16_migrated'))
      .limit(1);

    if (existingFlag[0]?.value === '1') {
      return;
    }

    const now = Date.now();
    const isoAt = (minutesAgo: number) => new Date(now - minutesAgo * 60_000).toISOString();

    const seededGames = [
      {
        id: 'minecraft',
        title: 'Minecraft',
        genre: 'Sandbox · Survival',
        platform: 'PC · Console · Mobile',
        releaseYear: 2011,
        summary:
          'Build limitless worlds block by block, mine deep caverns for rare ore, and survive the night solo or with friends across infinite procedural realms.',
        curatorNote:
          'Timeless creative freedom. Whether grinding hardcore survival or engineering redstone contraptions, every session turns into a new story.',
        coverImage: '/assets/games/minecraft.jpg',
        sourceType: 'curator' as const,
        submittedBy: 'k1ra.exe',
        votes: 42,
        ratings: [5, 5, 5, 5, 5, 4, 5, 5],
      },
      {
        id: 'call-of-duty',
        title: 'Call of Duty',
        genre: 'FPS · Action',
        platform: 'PC · PS5 · Xbox · Mobile',
        releaseYear: 2024,
        summary:
          'Fast-paced tactical gunplay across competitive multiplayer arenas, cinematic campaign missions, and high-stakes battle royale drop zones.',
        curatorNote:
          'Crisp weapon handling and nonstop adrenaline. Search & Destroy and Ranked lobbies never lose their competitive edge.',
        coverImage: '/assets/games/call-of-duty.jpg',
        sourceType: 'curator' as const,
        submittedBy: 'k1ra.exe',
        votes: 38,
        ratings: [5, 5, 4, 5, 5, 4, 5],
      },
      {
        id: 'fortnite',
        title: 'Fortnite',
        genre: 'Battle Royale · Action',
        platform: 'PC · Console · Mobile',
        releaseYear: 2017,
        summary:
          'Drop onto an ever-evolving island, master Zero Build or classic building mechanics, and outlast 99 rivals with kinetic mobility and seasonal crossovers.',
        curatorNote:
          'Zero Build squads with friends is unmatched chaotic fun, and the constant map refreshes keep every season feeling brand new.',
        coverImage: '/assets/games/fortnite.jpg',
        sourceType: 'curator' as const,
        submittedBy: 'k1ra.exe',
        votes: 35,
        ratings: [5, 4, 5, 5, 4, 5],
      },
      {
        id: 'mobile-legends',
        title: 'Mobile Legends',
        genre: 'MOBA · Strategy',
        platform: 'iOS · Android',
        releaseYear: 2016,
        summary:
          'Five-versus-five real-time MOBA clashes featuring rapid 10-second matchmaking, snappy lane rotations, and over a hundred distinct heroes.',
        curatorNote:
          'My go-to mobile competitive fix. Pulling off a clean late-game wipe in Mythic ranked feels electric every single time.',
        coverImage: '/assets/games/mobile-legends.jpg',
        sourceType: 'curator' as const,
        submittedBy: 'k1ra.exe',
        votes: 32,
        ratings: [5, 5, 4, 5, 4, 5],
      },
      {
        id: 'league-of-legends',
        title: 'League of Legends',
        genre: 'MOBA · Competitive',
        platform: 'PC · macOS',
        releaseYear: 2009,
        summary:
          'Master one of 160+ champions on Summoner’s Rift in deep five-on-five tactical warfare driven by wave control, objective timing, and teamfights.',
        curatorNote:
          'Unrivaled strategic depth. No other competitive game rewards macro awareness and mechanical outplays quite like Summoner’s Rift.',
        coverImage: '/assets/games/league-of-legends.jpg',
        sourceType: 'curator' as const,
        submittedBy: 'k1ra.exe',
        votes: 29,
        ratings: [5, 4, 5, 4, 5, 5],
      },
      {
        id: 'roblox',
        title: 'Roblox',
        genre: 'Platform · Sandbox',
        platform: 'PC · Console · Mobile',
        releaseYear: 2006,
        summary:
          'Explore millions of community-created worlds spanning obstacle courses, horror co-op, tycoons, and fast-paced shooters with seamless cross-play.',
        curatorNote:
          'An endless arcade inside one launcher—there is always a wild new community experience blowing up every weekend.',
        coverImage: '/assets/games/roblox.jpg',
        sourceType: 'community' as const,
        submittedBy: 'NadiaK',
        votes: 27,
        ratings: [5, 4, 5, 4, 5],
      },
      {
        id: 'ea-sports',
        title: 'EA Sports',
        genre: 'Sports · Football',
        platform: 'PC · PS5 · Xbox · Switch',
        releaseYear: 2024,
        summary:
          'Authentic stadium atmosphere, tactical Rush 5v5 matches, Ultimate Team squad building, and full club career progression on the virtual pitch.',
        curatorNote:
          'Couch co-op rivals and late-night Clubs sessions with the squad make EA Sports FC an undefeated staple.',
        coverImage: '/assets/games/ea-sports.jpg',
        sourceType: 'curator' as const,
        submittedBy: 'k1ra.exe',
        votes: 25,
        ratings: [5, 4, 4, 5, 4],
      },
      {
        id: 'efootball',
        title: 'eFootball',
        genre: 'Sports · Simulation',
        platform: 'PC · PS5 · Xbox · Mobile',
        releaseYear: 2024,
        summary:
          'Sharp ball physics, responsive one-on-one dribbling duels, and cross-platform Dream Team competitions built around precision passing.',
        curatorNote:
          'The weight of through-balls and manual finishing in eFootball still delivers the purest on-pitch football feel.',
        coverImage: '/assets/games/efootball.jpg',
        sourceType: 'community' as const,
        submittedBy: 'DevonR',
        votes: 23,
        ratings: [4, 5, 4, 5, 4],
      },
      {
        id: 'free-fire',
        title: 'Free Fire',
        genre: 'Battle Royale · Survival',
        platform: 'iOS · Android',
        releaseYear: 2017,
        summary:
          'Tight 10-minute 50-player survival drops and brisk 4v4 Clash Squad rounds designed for snappy gunplay and squad synergy on mobile.',
        curatorNote:
          'Built for instant action—zero downtime between queues and clutch Clash Squad rounds that come down to the final wall.',
        coverImage: '/assets/games/free-fire.jpg',
        sourceType: 'community' as const,
        submittedBy: 'Kaito99',
        votes: 21,
        ratings: [5, 4, 4, 5, 4],
      },
      {
        id: 'need-for-speed',
        title: 'Need for Speed',
        genre: 'Racing · Street',
        platform: 'PC · PS5 · Xbox',
        releaseYear: 2019,
        summary:
          'Push custom street builds through neon-lit midnight chases, risk everything in high-heat police pursuits, and dominate underground circuits.',
        curatorNote:
          'Pure nocturnal street-racing swagger. Dialing in twin-turbo builds and escaping Heat Level 5 chases never gets old.',
        coverImage: '/assets/games/need-for-speed.jpg',
        sourceType: 'curator' as const,
        submittedBy: 'k1ra.exe',
        votes: 19,
        ratings: [5, 5, 4, 4, 5],
      },
      {
        id: 'asphalt',
        title: 'Asphalt',
        genre: 'Arcade Racing',
        platform: 'PC · Console · Mobile',
        releaseYear: 2024,
        summary:
          'Tear across breathtaking global tracks in hypercars, chaining nitro shockwaves, barrel rolls, and high-speed takedowns at 120fps.',
        curatorNote:
          'Over-the-top arcade velocity at its finest. Every nitro pulse and ramp spin feels ridiculously satisfying.',
        coverImage: '/assets/games/asphalt.jpg',
        sourceType: 'curator' as const,
        submittedBy: 'k1ra.exe',
        votes: 17,
        ratings: [4, 5, 4, 5],
      },
      {
        id: 'clash-of-clans',
        title: 'Clash of Clans',
        genre: 'Strategy · Base Builder',
        platform: 'iOS · Android',
        releaseYear: 2012,
        summary:
          'Design impenetrable fortress layouts, upgrade troops and hero equipment, and coordinate precision Clan War raids with players worldwide.',
        curatorNote:
          'Over a decade later, planning a clean 3-star Clan War League attack with your clanmates is still peak mobile strategy.',
        coverImage: '/assets/games/clash-of-clans.jpg',
        sourceType: 'community' as const,
        submittedBy: 'MarcusV',
        votes: 16,
        ratings: [5, 4, 5, 4],
      },
      {
        id: 'among-us',
        title: 'Among Us',
        genre: 'Social Deduction · Party',
        platform: 'PC · Console · Mobile',
        releaseYear: 2018,
        summary:
          'Complete shipboard tasks while unmasking shapeshifting Impostors through tense emergency meetings, alibis, and chaotic voice-chat debates.',
        curatorNote:
          'Still the undisputed king of friend-group betrayal nights. One suspicious vent timing ruins every alibi.',
        coverImage: '/assets/games/among-us.jpg',
        sourceType: 'community' as const,
        submittedBy: 'ElenaV',
        votes: 15,
        ratings: [5, 4, 5, 4],
      },
      {
        id: 'fall-guys',
        title: 'Fall Guys',
        genre: 'Party · Obstacle Royale',
        platform: 'PC · Console · Mobile',
        releaseYear: 2020,
        summary:
          'Stumble, dive, and bounce through absurd physics-driven obstacle courses in colorful 32-player knockout rounds for the final Crown.',
        curatorNote:
          'Instant mood lifter. Nothing beats watching an entire lobby wipe out on the final spinning bar.',
        coverImage: '/assets/games/fall-guys.jpg',
        sourceType: 'community' as const,
        submittedBy: 'SoraTech',
        votes: 13,
        ratings: [4, 5, 4, 4],
      },
      {
        id: 'subway-surfers',
        title: 'Subway Surfers',
        genre: 'Endless Runner · Arcade',
        platform: 'iOS · Android',
        releaseYear: 2012,
        summary:
          'Dash down bustling rail tracks, vault oncoming trains, hoverboard through neon cityscapes, and chase impossible high-score multipliers.',
        curatorNote:
          'Pure arcade reflexes. The ultimate pick-up-and-play score chaser whenever you have five minutes to spare.',
        coverImage: '/assets/games/subway-surfers.jpg',
        sourceType: 'community' as const,
        submittedBy: 'TurboRex',
        votes: 11,
        ratings: [4, 5, 4],
      },
      {
        id: 'candy-crush',
        title: 'Candy Crush',
        genre: 'Puzzle · Match-3',
        platform: 'iOS · Android · Web',
        releaseYear: 2012,
        summary:
          'Chain color bombs, striped cascades, and wrapped combos across thousands of handcrafted puzzle boards with satisfying chain reactions.',
        curatorNote:
          'Deceptively clever puzzle pacing—hitting a screen-clearing double color-bomb combo never loses its spark.',
        coverImage: '/assets/games/candy-crush.jpg',
        sourceType: 'community' as const,
        submittedBy: 'Vesper',
        votes: 9,
        ratings: [4, 4, 5],
      },
    ];

    await db.transaction(async (tx) => {
      const checkAgain = await tx
        .select({ value: curatorSettings.value })
        .from(curatorSettings)
        .where(eq(curatorSettings.key, 'catalog_16_migrated'))
        .limit(1);

      if (checkAgain[0]?.value === '1') {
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
        createdAt: isoAt(3600 - idx * 90),
      }));

      await tx.insert(games).values(gameValues).onConflictDoNothing();

      const voteValues: (typeof votes.$inferInsert)[] = [];
      const ratingValues: (typeof ratings.$inferInsert)[] = [];

      for (const g of seededGames) {
        for (let v = 0; v < g.votes; v++) {
          voteValues.push({
            id: `seed-vote-${g.id}-${v}`,
            gameId: g.id,
            userUid: `seed_voter_${g.id}_${v}`,
            displayName: `Player${100 + v}`,
            createdAt: isoAt(2200 - v * 12),
          });
        }
        g.ratings.forEach((stars, rIdx) => {
          ratingValues.push({
            id: `seed-rating-${g.id}-${rIdx}`,
            gameId: g.id,
            userUid: `seed_rater_${g.id}_${rIdx}`,
            displayName: `Reviewer${rIdx + 1}`,
            stars,
            updatedAt: isoAt(1800 - rIdx * 20),
          });
        });
      }

      if (voteValues.length > 0) {
        await tx.insert(votes).values(voteValues).onConflictDoNothing();
      }
      if (ratingValues.length > 0) {
        await tx.insert(ratings).values(ratingValues).onConflictDoNothing();
      }

      await tx
        .insert(reviews)
        .values([
          {
            id: 'rev-mc-1',
            gameId: 'minecraft',
            userUid: 'seed_rev_1',
            authorName: 'ElenaV',
            stars: 5,
            headline: 'Infinite replayability across every playstyle',
            body: 'Whether you spend a weekend wiring automatic farms or exploring deep dark cities with friends, nothing else matches Minecraft’s creative sandbox magic.',
            pros: 'Endless building · Cross-platform co-op · Timeless soundtrack',
            createdAt: isoAt(920),
          },
          {
            id: 'rev-cod-1',
            gameId: 'call-of-duty',
            userUid: 'seed_rev_2',
            authorName: 'Kaito99',
            stars: 5,
            headline: 'Snappiest gunplay in the shooter space',
            body: 'Movement responsiveness and gunsmith tuning make every Search & Destroy clutch feel intense from the opening round.',
            pros: 'Crisp movement · Deep loadout tuning · Ranked play',
            createdAt: isoAt(710),
          },
          {
            id: 'rev-ml-1',
            gameId: 'mobile-legends',
            userUid: 'seed_rev_3',
            authorName: 'SoraTech',
            stars: 5,
            headline: 'Fastest 5v5 MOBA matches on mobile',
            body: 'Zero wasted time in queue, responsive joystick controls, and wild comeback potential around the late-game Lord fight.',
            pros: 'Quick matchmaking · Smooth controls · Huge hero pool',
            createdAt: isoAt(540),
          },
          {
            id: 'rev-nfs-1',
            gameId: 'need-for-speed',
            userUid: 'seed_rev_4',
            authorName: 'TurboRex',
            stars: 5,
            headline: 'Midnight chases with unmatched neon energy',
            body: 'Dialing in custom wraps and escaping high-heat cops through Palm City at night still gets my heart racing.',
            pros: 'Deep car customization · Intense police chases',
            createdAt: isoAt(410),
          },
          {
            id: 'rev-lol-1',
            gameId: 'league-of-legends',
            userUid: 'seed_rev_5',
            authorName: 'NadiaK',
            stars: 5,
            headline: 'The deepest team strategy game on PC',
            body: 'Every patch shifts the meta just enough to reward mastery while keeping Baron steals and teamfights unforgettable.',
            pros: 'High skill ceiling · Iconic roster · Endless depth',
            createdAt: isoAt(320),
          },
        ])
        .onConflictDoNothing();

      await tx
        .insert(comments)
        .values([
          {
            id: 'cmt-mc-1',
            gameId: 'minecraft',
            parentId: null,
            userUid: 'seed_cmt_1',
            authorName: 'Vesper',
            body: 'Survival realm or creative megabuilds—what are you grinding right now?',
            createdAt: isoAt(480),
          },
          {
            id: 'cmt-mc-2',
            gameId: 'minecraft',
            parentId: 'cmt-mc-1',
            userUid: 'seed_cmt_2',
            authorName: 'ElenaV',
            body: 'Hardcore survival with a coastal castle base and zero elytra until the Ender Dragon is down.',
            createdAt: isoAt(450),
          },
          {
            id: 'cmt-fn-1',
            gameId: 'fortnite',
            parentId: null,
            userUid: 'seed_cmt_3',
            authorName: 'Jaxen',
            body: 'Zero Build Trios has been carrying our late-night squad sessions all month.',
            createdAt: isoAt(290),
          },
          {
            id: 'cmt-au-1',
            gameId: 'among-us',
            parentId: null,
            userUid: 'seed_cmt_4',
            authorName: 'DevonR',
            body: '10-player lobbies with Proximity Voice are still undefeated for pure comedy.',
            createdAt: isoAt(180),
          },
        ])
        .onConflictDoNothing();

      await tx
        .insert(curatorSettings)
        .values({ key: 'catalog_16_migrated', value: '1' })
        .onConflictDoUpdate({
          target: curatorSettings.key,
          set: { value: '1' },
        });
    });
  } catch (error) {
    console.error('Database seeding failed:', error);
    throw new Error('Failed to initialize arcade catalog.', { cause: error });
  }
}

export async function listGames(viewerUid?: string): Promise<Game[]> {
  try {
    await ensureSeeded();

    const [gameRows, voteRows, ratingRows, reviewRows, commentRows] = await Promise.all([
      db.select().from(games),
      db.select({ gameId: votes.gameId, userUid: votes.userUid }).from(votes),
      db
        .select({ gameId: ratings.gameId, userUid: ratings.userUid, stars: ratings.stars })
        .from(ratings),
      db.select({ gameId: reviews.gameId }).from(reviews),
      db.select({ gameId: comments.gameId }).from(comments),
    ]);

    const voteCounts = new Map<string, number>();
    const votedGames = new Set<string>();
    for (const v of voteRows) {
      voteCounts.set(v.gameId, (voteCounts.get(v.gameId) ?? 0) + 1);
      if (viewerUid && v.userUid === viewerUid) {
        votedGames.add(v.gameId);
      }
    }

    const ratingSum = new Map<string, number>();
    const ratingCount = new Map<string, number>();
    const viewerRatingMap = new Map<string, number>();
    for (const r of ratingRows) {
      ratingSum.set(r.gameId, (ratingSum.get(r.gameId) ?? 0) + r.stars);
      ratingCount.set(r.gameId, (ratingCount.get(r.gameId) ?? 0) + 1);
      if (viewerUid && r.userUid === viewerUid) {
        viewerRatingMap.set(r.gameId, r.stars);
      }
    }

    const reviewCounts = new Map<string, number>();
    for (const rv of reviewRows) {
      reviewCounts.set(rv.gameId, (reviewCounts.get(rv.gameId) ?? 0) + 1);
    }

    const commentCounts = new Map<string, number>();
    for (const c of commentRows) {
      commentCounts.set(c.gameId, (commentCounts.get(c.gameId) ?? 0) + 1);
    }

    const mapped: Game[] = gameRows.map((g) => {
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
        sourceType: g.sourceType === 'curator' ? 'curator' : 'community',
        submittedBy: g.submittedBy,
        createdAt: g.createdAt,
        totalVotes: voteCounts.get(g.id) ?? 0,
        averageRating: avg,
        ratingCount: rCount,
        reviewCount: reviewCounts.get(g.id) ?? 0,
        commentCount: commentCounts.get(g.id) ?? 0,
        viewerHasVoted: votedGames.has(g.id),
        viewerRating: viewerRatingMap.get(g.id) ?? null,
      };
    });

    mapped.sort((a, b) => {
      if (b.totalVotes !== a.totalVotes) return b.totalVotes - a.totalVotes;
      if (b.averageRating !== a.averageRating) return b.averageRating - a.averageRating;
      return b.createdAt.localeCompare(a.createdAt);
    });

    return mapped;
  } catch (error) {
    console.error('Failed to list games:', error);
    throw new Error('Unable to load games from database.', { cause: error });
  }
}

export async function getGameById(gameId: string, viewerUid?: string): Promise<Game | null> {
  try {
    await ensureSeeded();

    const [gameRow] = await db.select().from(games).where(eq(games.id, gameId)).limit(1);
    if (!gameRow) {
      return null;
    }

    const [voteRows, ratingRows, reviewRows, commentRows] = await Promise.all([
      db
        .select({ userUid: votes.userUid })
        .from(votes)
        .where(eq(votes.gameId, gameId)),
      db
        .select({ userUid: ratings.userUid, stars: ratings.stars })
        .from(ratings)
        .where(eq(ratings.gameId, gameId)),
      db.select({ id: reviews.id }).from(reviews).where(eq(reviews.gameId, gameId)),
      db.select({ id: comments.id }).from(comments).where(eq(comments.gameId, gameId)),
    ]);

    const rCount = ratingRows.length;
    const rSum = ratingRows.reduce((acc, row) => acc + row.stars, 0);
    const viewerVote = viewerUid ? voteRows.some((v) => v.userUid === viewerUid) : false;
    const viewerRateRow = viewerUid ? ratingRows.find((r) => r.userUid === viewerUid) : undefined;

    return {
      id: gameRow.id,
      title: gameRow.title,
      genre: gameRow.genre,
      platform: gameRow.platform,
      releaseYear: gameRow.releaseYear,
      summary: gameRow.summary,
      curatorNote: gameRow.curatorNote,
      coverImage: gameRow.coverImage,
      sourceType: gameRow.sourceType === 'curator' ? 'curator' : 'community',
      submittedBy: gameRow.submittedBy,
      createdAt: gameRow.createdAt,
      totalVotes: voteRows.length,
      averageRating: rCount > 0 ? Number((rSum / rCount).toFixed(1)) : 0,
      ratingCount: rCount,
      reviewCount: reviewRows.length,
      commentCount: commentRows.length,
      viewerHasVoted: viewerVote,
      viewerRating: viewerRateRow ? viewerRateRow.stars : null,
    };
  } catch (error) {
    console.error('Failed to get game by id:', error);
    throw new Error('Unable to load game details.', { cause: error });
  }
}

export async function getGameDetail(
  gameId: string,
  viewerUid?: string
): Promise<GameDetailResponse | null> {
  try {
    const game = await getGameById(gameId, viewerUid);
    if (!game) {
      return null;
    }

    const [reviewRows, commentRows, ratingRows] = await Promise.all([
      db
        .select({
          id: reviews.id,
          gameId: reviews.gameId,
          authorName: reviews.authorName,
          stars: reviews.stars,
          headline: reviews.headline,
          body: reviews.body,
          pros: reviews.pros,
          createdAt: reviews.createdAt,
        })
        .from(reviews)
        .where(eq(reviews.gameId, gameId))
        .orderBy(desc(reviews.createdAt)),
      db
        .select({
          id: comments.id,
          gameId: comments.gameId,
          parentId: comments.parentId,
          authorName: comments.authorName,
          body: comments.body,
          createdAt: comments.createdAt,
        })
        .from(comments)
        .where(eq(comments.gameId, gameId))
        .orderBy(asc(comments.createdAt)),
      db.select({ stars: ratings.stars }).from(ratings).where(eq(ratings.gameId, gameId)),
    ]);

    const distMap = new Map<number, number>();
    for (const row of ratingRows) {
      distMap.set(row.stars, (distMap.get(row.stars) ?? 0) + 1);
    }

    const distribution: RatingDistribution[] = [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: distMap.get(stars) ?? 0,
    }));

    return {
      game,
      reviews: reviewRows as Review[],
      comments: commentRows as GameComment[],
      distribution,
    };
  } catch (error) {
    console.error('Failed to load game detail:', error);
    throw new Error('Unable to load game details.', { cause: error });
  }
}

export async function createGame(input: {
  title: string;
  genre: string;
  platform: string;
  releaseYear: number;
  summary: string;
  curatorNote: string;
  coverImage: string;
  sourceType: GameSourceType;
  submittedBy: string;
  userUid: string;
}): Promise<Game> {
  try {
    await ensureSeeded();

    const idBase = input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    const id = `${idBase || 'game'}-${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();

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
        createdAt: now,
      });

      await tx.insert(votes).values({
        id: crypto.randomUUID(),
        gameId: id,
        userUid: input.userUid,
        displayName: input.submittedBy,
        createdAt: now,
      });
    });

    const created = await getGameById(id, input.userUid);
    if (!created) {
      throw new Error('Failed to read created game');
    }
    return created;
  } catch (error) {
    console.error('Failed to create game:', error);
    throw new Error('Unable to save new game.', { cause: error });
  }
}

export async function toggleVote(
  gameId: string,
  userUid: string,
  displayName: string
): Promise<{ voted: boolean; game: Game } | null> {
  try {
    await ensureSeeded();

    const [exists] = await db
      .select({ id: games.id })
      .from(games)
      .where(eq(games.id, gameId))
      .limit(1);
    if (!exists) {
      return null;
    }

    const [existingVote] = await db
      .select({ id: votes.id })
      .from(votes)
      .where(and(eq(votes.gameId, gameId), eq(votes.userUid, userUid)))
      .limit(1);

    let voted = false;
    if (existingVote) {
      await db.delete(votes).where(eq(votes.id, existingVote.id));
      voted = false;
    } else {
      await db
        .insert(votes)
        .values({
          id: crypto.randomUUID(),
          gameId,
          userUid,
          displayName,
          createdAt: new Date().toISOString(),
        })
        .onConflictDoNothing();
      voted = true;
    }

    const game = await getGameById(gameId, userUid);
    if (!game) {
      return null;
    }
    return { voted, game };
  } catch (error) {
    console.error('Failed to toggle vote:', error);
    throw new Error('Unable to update vote.', { cause: error });
  }
}

export async function upsertRating(
  gameId: string,
  userUid: string,
  displayName: string,
  stars: number
): Promise<{ game: Game; distribution: RatingDistribution[] } | null> {
  try {
    await ensureSeeded();

    const [exists] = await db
      .select({ id: games.id })
      .from(games)
      .where(eq(games.id, gameId))
      .limit(1);
    if (!exists) {
      return null;
    }

    const now = new Date().toISOString();
    await db
      .insert(ratings)
      .values({
        id: crypto.randomUUID(),
        gameId,
        userUid,
        displayName,
        stars,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [ratings.gameId, ratings.userUid],
        set: {
          stars,
          displayName,
          updatedAt: now,
        },
      });

    const detail = await getGameDetail(gameId, userUid);
    if (!detail) {
      return null;
    }
    return { game: detail.game, distribution: detail.distribution };
  } catch (error) {
    console.error('Failed to upsert rating:', error);
    throw new Error('Unable to save star rating.', { cause: error });
  }
}

export async function createReview(input: {
  gameId: string;
  userUid: string;
  authorName: string;
  stars: number;
  headline: string;
  body: string;
  pros: string;
}): Promise<{ review: Review; game: Game; distribution: RatingDistribution[] } | null> {
  try {
    await ensureSeeded();

    const [exists] = await db
      .select({ id: games.id })
      .from(games)
      .where(eq(games.id, input.gameId))
      .limit(1);
    if (!exists) {
      return null;
    }

    const reviewId = crypto.randomUUID();
    const now = new Date().toISOString();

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
        createdAt: now,
      });

      await tx
        .insert(ratings)
        .values({
          id: crypto.randomUUID(),
          gameId: input.gameId,
          userUid: input.userUid,
          displayName: input.authorName,
          stars: input.stars,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [ratings.gameId, ratings.userUid],
          set: {
            stars: input.stars,
            displayName: input.authorName,
            updatedAt: now,
          },
        });
    });

    const detail = await getGameDetail(input.gameId, input.userUid);
    const review = detail?.reviews.find((r) => r.id === reviewId);
    if (!detail || !review) {
      return null;
    }
    return { review, game: detail.game, distribution: detail.distribution };
  } catch (error) {
    console.error('Failed to create review:', error);
    throw new Error('Unable to publish review.', { cause: error });
  }
}

export async function createComment(input: {
  gameId: string;
  parentId: string | null;
  userUid: string;
  authorName: string;
  body: string;
}): Promise<{ comment: GameComment; game: Game } | null> {
  try {
    await ensureSeeded();

    const [exists] = await db
      .select({ id: games.id })
      .from(games)
      .where(eq(games.id, input.gameId))
      .limit(1);
    if (!exists) {
      return null;
    }

    if (input.parentId) {
      const [parent] = await db
        .select({ id: comments.id })
        .from(comments)
        .where(and(eq(comments.id, input.parentId), eq(comments.gameId, input.gameId)))
        .limit(1);
      if (!parent) {
        return null;
      }
    }

    const commentId = crypto.randomUUID();
    const now = new Date().toISOString();

    await db.insert(comments).values({
      id: commentId,
      gameId: input.gameId,
      parentId: input.parentId,
      userUid: input.userUid,
      authorName: input.authorName,
      body: input.body,
      createdAt: now,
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
        createdAt: now,
      },
      game,
    };
  } catch (error) {
    console.error('Failed to create comment:', error);
    throw new Error('Unable to post comment.', { cause: error });
  }
}

// Curator Passcode & Owner Verification
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const OWNER_EMAIL = (process.env.CURATOR_EMAIL || 'abdulmud2001@gmail.com').toLowerCase();

export function isOwnerEmail(email?: string): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === OWNER_EMAIL;
}

export async function getCuratorStatus(): Promise<{ envConfigured: boolean; claimed: boolean }> {
  try {
    const envConfigured = Boolean(
      process.env.CURATOR_PASSCODE && process.env.CURATOR_PASSCODE.trim().length > 0
    );
    const [row] = await db
      .select({ value: curatorSettings.value })
      .from(curatorSettings)
      .where(eq(curatorSettings.key, 'passcode_hash'))
      .limit(1);
    return {
      envConfigured,
      claimed: Boolean(row?.value),
    };
  } catch (error) {
    console.error('Failed to fetch curator status:', error);
    throw new Error('Unable to check curator status.', { cause: error });
  }
}

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasscodeHash(passcode: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  const expected = Buffer.from(hexHash, 'hex');
  const actual = crypto.scryptSync(passcode, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export async function claimCuratorPasscode(passcode: string): Promise<string | null> {
  try {
    const status = await getCuratorStatus();
    if (status.envConfigured || status.claimed) {
      return null;
    }
    const hashed = hashPasscode(passcode);
    const inserted = await db
      .insert(curatorSettings)
      .values({ key: 'passcode_hash', value: hashed })
      .onConflictDoNothing()
      .returning();

    if (inserted.length === 0) {
      return null;
    }
    return issueCuratorToken();
  } catch (error) {
    console.error('Failed to claim curator passcode:', error);
    throw new Error('Unable to claim curator passcode.', { cause: error });
  }
}

export async function verifyCuratorPasscode(passcode: string): Promise<string | null> {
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

    const [row] = await db
      .select({ value: curatorSettings.value })
      .from(curatorSettings)
      .where(eq(curatorSettings.key, 'passcode_hash'))
      .limit(1);

    if (!row?.value) {
      return null;
    }
    if (verifyPasscodeHash(passcode, row.value)) {
      return issueCuratorToken();
    }
    return null;
  } catch (error) {
    console.error('Failed to verify curator passcode:', error);
    throw new Error('Unable to verify curator passcode.', { cause: error });
  }
}

export function issueCuratorToken(): string {
  const exp = Date.now() + 12 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ role: 'curator', exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyCuratorToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'curator' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}
