import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  claimCuratorPasscode,
  createComment,
  createGame,
  createReview,
  getCuratorStatus,
  getGameDetail,
  isOwnerEmail,
  listGames,
  toggleVote,
  upsertRating,
  verifyCuratorPasscode,
  verifyCuratorToken,
} from './src/db/arcade.ts';
import { getOrCreateUser } from './src/db/users.ts';
import { optionalAuth, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { getGamingNews } from './src/server/newsProxy.ts';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '256kb' }));

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function validateCoverImage(raw: unknown): string {
  const val = cleanText(raw, 500);
  if (!val) return '';
  if (val.startsWith('/src/assets/images/') || val.startsWith('/assets/games/')) {
    return val;
  }
  try {
    const u = new URL(val);
    if (u.protocol === 'https:' || u.protocol === 'http:') {
      return u.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function getCuratorHeaderToken(req: express.Request): string | undefined {
  const raw = req.header('x-curator-token');
  return raw ? raw.trim() : undefined;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Auth sync endpoint (registers or updates signed-in Firebase user in PostgreSQL)
app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email || '';
    const displayName =
      cleanText(req.body?.displayName, 40) ||
      cleanText(req.user!.name, 40) ||
      (email ? email.split('@')[0] : 'Player');

    const user = await getOrCreateUser(uid, email, displayName);
    res.json({
      user: {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        isCurator: isOwnerEmail(email),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to sync account';
    res.status(500).json({ error: message });
  }
});

// Curator authentication & status
app.get('/api/curator/status', requireAuth, async (req: AuthRequest, res) => {
  try {
    const status = await getCuratorStatus();
    res.json({
      ...status,
      isOwner: isOwnerEmail(req.user?.email),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to check curator status';
    res.status(500).json({ error: message });
  }
});

app.post('/api/curator/claim', requireAuth, async (req: AuthRequest, res) => {
  try {
    const passcode = cleanText(req.body?.passcode, 64);
    if (passcode.length < 4) {
      res.status(400).json({ error: 'Passcode must be at least 4 characters.' });
      return;
    }
    const token = await claimCuratorPasscode(passcode);
    if (!token) {
      res.status(409).json({ error: 'Curator passcode is already configured.' });
      return;
    }
    res.json({ token });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to claim curator passcode';
    res.status(500).json({ error: message });
  }
});

app.post('/api/curator/verify', requireAuth, async (req: AuthRequest, res) => {
  try {
    const passcode = cleanText(req.body?.passcode, 64);
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }
    const token = await verifyCuratorPasscode(passcode);
    if (!token) {
      res.status(401).json({ error: 'Invalid curator passcode.' });
      return;
    }
    res.json({ token });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to verify curator passcode';
    res.status(500).json({ error: message });
  }
});

// Games catalog & rankings
app.get('/api/games', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const games = await listGames(req.user?.uid);
    res.json({ games });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load games';
    res.status(500).json({ error: message });
  }
});

app.get('/api/games/:id', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const gameId = cleanText(req.params.id, 80);
    const detail = await getGameDetail(gameId, req.user?.uid);
    if (!detail) {
      res.status(404).json({ error: 'Game not found.' });
      return;
    }
    res.json(detail);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load game details';
    res.status(500).json({ error: message });
  }
});

app.post('/api/games', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userUid = req.user!.uid;
    const email = req.user!.email || '';
    const title = cleanText(req.body?.title, 100);
    const genre = cleanText(req.body?.genre, 48);
    const platform = cleanText(req.body?.platform, 64);
    const releaseYearRaw = Number(req.body?.releaseYear);
    const summary = cleanText(req.body?.summary, 600);
    const curatorNote = cleanText(req.body?.curatorNote, 500);
    const submittedBy =
      cleanText(req.body?.submittedBy, 40) ||
      cleanText(req.user!.name, 40) ||
      'Player';
    const coverImage = validateCoverImage(req.body?.coverImage);
    const requestedSource = req.body?.sourceType === 'curator' ? 'curator' : 'community';

    if (title.length < 2 || genre.length < 2 || platform.length < 2 || summary.length < 10) {
      res.status(400).json({ error: 'Please provide a valid title, genre, platform, and summary.' });
      return;
    }

    const currentYear = new Date().getFullYear() + 2;
    const releaseYear =
      Number.isInteger(releaseYearRaw) && releaseYearRaw >= 1972 && releaseYearRaw <= currentYear
        ? releaseYearRaw
        : new Date().getFullYear();

    if (requestedSource === 'curator') {
      const curatorToken = getCuratorHeaderToken(req);
      if (!isOwnerEmail(email) && !verifyCuratorToken(curatorToken)) {
        res.status(403).json({ error: 'Curator unlock required to publish to My Picks.' });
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
      submittedBy: requestedSource === 'curator' ? 'k1ra.exe' : submittedBy,
      userUid,
    });

    res.status(201).json({ game });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to save game';
    res.status(500).json({ error: message });
  }
});

app.post('/api/games/:id/vote', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userUid = req.user!.uid;
    const email = req.user!.email || '';
    const gameId = cleanText(req.params.id, 80);
    const displayName =
      cleanText(req.body?.displayName, 40) ||
      cleanText(req.user!.name, 40) ||
      'Player';

    await getOrCreateUser(userUid, email, displayName);

    const result = await toggleVote(gameId, userUid, displayName);
    if (!result) {
      res.status(404).json({ error: 'Game not found.' });
      return;
    }
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to update vote';
    res.status(500).json({ error: message });
  }
});

app.post('/api/games/:id/rate', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userUid = req.user!.uid;
    const email = req.user!.email || '';
    const gameId = cleanText(req.params.id, 80);
    const displayName =
      cleanText(req.body?.displayName, 40) ||
      cleanText(req.user!.name, 40) ||
      'Player';
    const stars = Number(req.body?.stars);

    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
      return;
    }

    await getOrCreateUser(userUid, email, displayName);

    const result = await upsertRating(gameId, userUid, displayName, stars);
    if (!result) {
      res.status(404).json({ error: 'Game not found.' });
      return;
    }
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to save rating';
    res.status(500).json({ error: message });
  }
});

app.post('/api/games/:id/reviews', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userUid = req.user!.uid;
    const email = req.user!.email || '';
    const gameId = cleanText(req.params.id, 80);
    const authorName =
      cleanText(req.body?.authorName, 40) ||
      cleanText(req.user!.name, 40) ||
      'Player';
    const stars = Number(req.body?.stars);
    const headline = cleanText(req.body?.headline, 120);
    const body = cleanText(req.body?.body, 2000);
    const pros = cleanText(req.body?.pros, 200);

    if (!authorName || headline.length < 3 || body.length < 10) {
      res.status(400).json({ error: 'Display name, headline, and review body are required.' });
      return;
    }
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      res.status(400).json({ error: 'Review star rating must be between 1 and 5.' });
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
      pros,
    });

    if (!result) {
      res.status(404).json({ error: 'Game not found.' });
      return;
    }
    res.status(201).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to publish review';
    res.status(500).json({ error: message });
  }
});

app.post('/api/games/:id/comments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const userUid = req.user!.uid;
    const email = req.user!.email || '';
    const gameId = cleanText(req.params.id, 80);
    const authorName =
      cleanText(req.body?.authorName, 40) ||
      cleanText(req.user!.name, 40) ||
      'Player';
    const body = cleanText(req.body?.body, 1000);
    const parentId = req.body?.parentId ? cleanText(req.body.parentId, 80) : null;

    if (!authorName || body.length < 2) {
      res.status(400).json({ error: 'Display name and comment text are required.' });
      return;
    }

    await getOrCreateUser(userUid, email, authorName);

    const result = await createComment({
      gameId,
      parentId,
      userUid,
      authorName,
      body,
    });

    if (!result) {
      res.status(404).json({ error: 'Game or parent comment not found.' });
      return;
    }
    res.status(201).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to post comment';
    res.status(500).json({ error: message });
  }
});

// Live Gaming News RSS Proxy
app.get('/api/news', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === 'true';
    const data = await getGamingNews(forceRefresh);
    res.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load gaming news';
    res.status(502).json({ error: message, articles: [], sources: [], fetchedAt: new Date().toISOString() });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Arcade Vault server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
