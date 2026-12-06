import { createApiApp } from './app.ts';

let cachedApp: ReturnType<typeof createApiApp> | null = null;

export function getVercelApp() {
  if (!cachedApp) {
    cachedApp = createApiApp();
  }
  return cachedApp;
}
