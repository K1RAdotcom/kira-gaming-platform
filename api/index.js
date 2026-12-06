const { getVercelApp } = require('./_app.cjs');

module.exports = async function handler(req, res) {
  try {
    const app = getVercelApp();
    return app(req, res);
  } catch (err) {
    console.error('Vercel API handler error:', err);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Unable to process request',
      })
    );
  }
};
