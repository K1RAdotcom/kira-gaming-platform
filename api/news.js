const { getGamingNews } = require('./_news.cjs');

module.exports = async function handler(req, res) {
  try {
    const parsed = new URL(req.url || '/api/news', 'http://localhost');
    const forceRefresh = parsed.searchParams.get('refresh') === 'true';
    const data = await getGamingNews(forceRefresh);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(data));
  } catch (err) {
    console.error('Vercel news handler error:', err);
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Unable to load gaming news',
        articles: [],
        sources: [],
        fetchedAt: new Date().toISOString(),
      })
    );
  }
};
