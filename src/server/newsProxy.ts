import { XMLParser } from 'fast-xml-parser';
import crypto from 'node:crypto';
import type { NewsArticle, NewsResponse } from '../types.ts';

interface FeedSource {
  name: string;
  url: string;
  defaultCategory: string;
}

const FEED_ALLOWLIST: FeedSource[] = [
  { name: 'PC Gamer', url: 'https://www.pcgamer.com/rss/', defaultCategory: 'PC & Hardware' },
  { name: 'Eurogamer', url: 'https://www.eurogamer.net/feed', defaultCategory: 'Industry' },
  { name: 'Gematsu', url: 'https://www.gematsu.com/feed', defaultCategory: 'Releases' },
  { name: 'GameSpot', url: 'https://www.gamespot.com/feeds/mashup/', defaultCategory: 'News & Features' },
  { name: 'Rock Paper Shotgun', url: 'https://www.rockpapershotgun.com/feed', defaultCategory: 'Indie & PC' },
];

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  trimValues: true,
});

const CACHE_TTL_MS = 10 * 60 * 1000;
const MIN_REFRESH_GAP_MS = 8 * 1000;

let cachedNews: NewsResponse | null = null;
let lastFetchTs = 0;

function sanitizeHttpUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function decodeAndStripHtml(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const noTags = raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');

  const decoded = noTags
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&hellip;/g, '...')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 31 ? String.fromCodePoint(code) : ' ';
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 31 ? String.fromCodePoint(code) : ' ';
    });

  return decoded.replace(/\s+/g, ' ').trim();
}

function extractText(field: unknown): string {
  if (typeof field === 'string') return field;
  if (field && typeof field === 'object') {
    const obj = field as Record<string, unknown>;
    if (typeof obj['#text'] === 'string') return obj['#text'];
    if (typeof obj.__cdata === 'string') return obj.__cdata;
  }
  return '';
}

function extractAtomLink(linkField: unknown): string {
  if (typeof linkField === 'string') return sanitizeHttpUrl(linkField);
  if (Array.isArray(linkField)) {
    const alternate = linkField.find(
      (item) => item && typeof item === 'object' && (item as Record<string, unknown>)['@_rel'] === 'alternate'
    ) as Record<string, unknown> | undefined;
    if (alternate && typeof alternate['@_href'] === 'string') {
      return sanitizeHttpUrl(alternate['@_href']);
    }
    for (const item of linkField) {
      if (item && typeof item === 'object' && typeof (item as Record<string, unknown>)['@_href'] === 'string') {
        const candidate = sanitizeHttpUrl((item as Record<string, unknown>)['@_href']);
        if (candidate) return candidate;
      }
    }
  }
  if (linkField && typeof linkField === 'object') {
    const obj = linkField as Record<string, unknown>;
    if (typeof obj['@_href'] === 'string') return sanitizeHttpUrl(obj['@_href']);
  }
  return '';
}

function extractImageUrl(item: Record<string, unknown>, rawDesc: string): string {
  const mediaContent = item['media:content'];
  if (mediaContent && typeof mediaContent === 'object') {
    const mc = Array.isArray(mediaContent) ? mediaContent[0] : mediaContent;
    if (mc && typeof mc === 'object' && typeof (mc as Record<string, unknown>)['@_url'] === 'string') {
      const url = sanitizeHttpUrl((mc as Record<string, unknown>)['@_url']);
      if (url) return url;
    }
  }

  const mediaThumb = item['media:thumbnail'];
  if (mediaThumb && typeof mediaThumb === 'object') {
    const mt = Array.isArray(mediaThumb) ? mediaThumb[0] : mediaThumb;
    if (mt && typeof mt === 'object' && typeof (mt as Record<string, unknown>)['@_url'] === 'string') {
      const url = sanitizeHttpUrl((mt as Record<string, unknown>)['@_url']);
      if (url) return url;
    }
  }

  const enclosure = item.enclosure;
  if (enclosure && typeof enclosure === 'object') {
    const enc = Array.isArray(enclosure) ? enclosure[0] : enclosure;
    if (enc && typeof enc === 'object') {
      const type = String((enc as Record<string, unknown>)['@_type'] ?? '');
      if (!type || type.startsWith('image/')) {
        const url = sanitizeHttpUrl((enc as Record<string, unknown>)['@_url']);
        if (url) return url;
      }
    }
  }

  const imgMatch = rawDesc.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch?.[1]) {
    return sanitizeHttpUrl(imgMatch[1]);
  }
  return '';
}

function parseCategory(item: Record<string, unknown>, fallback: string): string {
  const cat = item.category;
  if (typeof cat === 'string') {
    const clean = decodeAndStripHtml(cat).slice(0, 32);
    return clean || fallback;
  }
  if (Array.isArray(cat) && cat.length > 0) {
    const first = cat[0];
    if (typeof first === 'string') return decodeAndStripHtml(first).slice(0, 32) || fallback;
    if (first && typeof first === 'object') {
      const label = extractText(first) || String((first as Record<string, unknown>)['@_term'] ?? '');
      const clean = decodeAndStripHtml(label).slice(0, 32);
      if (clean) return clean;
    }
  }
  if (cat && typeof cat === 'object') {
    const label = extractText(cat) || String((cat as Record<string, unknown>)['@_term'] ?? '');
    const clean = decodeAndStripHtml(label).slice(0, 32);
    if (clean) return clean;
  }
  return fallback;
}

async function fetchSingleFeed(source: FeedSource): Promise<NewsArticle[]> {
  const res = await fetch(source.url, {
    headers: {
      'User-Agent': 'ArcadeVaultNewsReader/1.0 (+https://arcadevault.local)',
      Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9',
    },
    signal: AbortSignal.timeout(6500),
  });

  if (!res.ok) {
    throw new Error(`${source.name} returned HTTP ${res.status}`);
  }

  const xml = await res.text();
  const parsed = parser.parse(xml) as Record<string, unknown>;

  let rawItems: Record<string, unknown>[] = [];
  const rss = parsed.rss as Record<string, unknown> | undefined;
  const channel = rss?.channel as Record<string, unknown> | undefined;
  if (channel?.item) {
    rawItems = Array.isArray(channel.item)
      ? (channel.item as Record<string, unknown>[])
      : [channel.item as Record<string, unknown>];
  } else if (parsed.feed && typeof parsed.feed === 'object') {
    const feed = parsed.feed as Record<string, unknown>;
    if (feed.entry) {
      rawItems = Array.isArray(feed.entry)
        ? (feed.entry as Record<string, unknown>[])
        : [feed.entry as Record<string, unknown>];
    }
  }

  const articles: NewsArticle[] = [];
  for (const item of rawItems.slice(0, 10)) {
    const title = decodeAndStripHtml(extractText(item.title));
    const link = sanitizeHttpUrl(extractText(item.link)) || extractAtomLink(item.link);
    if (!title || !link) continue;

    const rawBody =
      extractText(item.description) ||
      extractText(item.summary) ||
      extractText(item['content:encoded']) ||
      extractText(item.content);
    const plainSummary = decodeAndStripHtml(rawBody);
    const summary =
      plainSummary.length > 210 ? `${plainSummary.slice(0, 207).trim()}...` : plainSummary || 'Read full story for details.';

    const dateStr = extractText(item.pubDate) || extractText(item.published) || extractText(item.updated);
    const parsedDate = dateStr ? new Date(dateStr) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime()) ? new Date().toISOString() : parsedDate.toISOString();

    const imageUrl = extractImageUrl(item, rawBody);
    const category = parseCategory(item, source.defaultCategory);

    articles.push({
      id: crypto.createHash('sha1').update(`${source.name}:${link}`).digest('hex').slice(0, 16),
      title: title.slice(0, 180),
      link,
      source: source.name,
      category,
      publishedAt,
      summary,
      imageUrl,
    });
  }

  return articles;
}

export async function getGamingNews(forceRefresh = false): Promise<NewsResponse> {
  const now = Date.now();

  if (cachedNews && !forceRefresh && now - lastFetchTs < CACHE_TTL_MS) {
    return { ...cachedNews, fromCache: true };
  }

  if (cachedNews && forceRefresh && now - lastFetchTs < MIN_REFRESH_GAP_MS) {
    return { ...cachedNews, fromCache: true };
  }

  const results = await Promise.allSettled(FEED_ALLOWLIST.map((src) => fetchSingleFeed(src)));

  const merged: NewsArticle[] = [];
  const activeSources: string[] = [];
  const failedSources: string[] = [];

  results.forEach((result, idx) => {
    const sourceName = FEED_ALLOWLIST[idx].name;
    if (result.status === 'fulfilled' && result.value.length > 0) {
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
      partialError: 'Live feeds could not be reached right now. Showing recently cached headlines.',
    };
  }

  const seenLinks = new Set<string>();
  const uniqueArticles = merged
    .filter((a) => {
      if (seenLinks.has(a.link)) return false;
      seenLinks.add(a.link);
      return true;
    })
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, 36);

  const response: NewsResponse = {
    articles: uniqueArticles,
    fetchedAt: new Date(now).toISOString(),
    sources: activeSources,
    fromCache: false,
    ...(failedSources.length > 0 && uniqueArticles.length > 0
      ? { partialError: `Some feeds timed out (${failedSources.join(', ')})` }
      : {}),
    ...(uniqueArticles.length === 0
      ? { partialError: 'Upstream gaming RSS feeds are currently unreachable from this network.' }
      : {}),
  };

  if (uniqueArticles.length > 0) {
    cachedNews = response;
    lastFetchTs = now;
  }

  return response;
}
