import express from 'express';
import { createApiApp } from './app.ts';

const apiApp = createApiApp();
const vercelApp = express();

// Reconstruct original /api/... path when Vercel routes /api/(.*) to /api?__vercel_path=$1
vercelApp.use((req, _res, next) => {
  const rawPath = req.query?.__vercel_path;
  const pathSegment = Array.isArray(rawPath) ? rawPath[0] : rawPath;
  if (typeof pathSegment === 'string' && pathSegment.length > 0) {
    const parsed = new URL(req.url || '/', 'http://localhost');
    parsed.searchParams.delete('__vercel_path');
    const remainingQuery = parsed.searchParams.toString();
    const cleaned = pathSegment.startsWith('/') ? pathSegment.slice(1) : pathSegment;
    req.url = `/api/${cleaned}${remainingQuery ? `?${remainingQuery}` : ''}`;
  }
  next();
});

vercelApp.use(apiApp);

export default vercelApp;
