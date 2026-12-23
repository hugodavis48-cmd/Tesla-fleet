import { app, initServerSupabasePersistence } from '../server.ts';

let initPromise: Promise<void> | null = null;

export default async function handler(req: any, res: any) {
  if (!initPromise) {
    initPromise = initServerSupabasePersistence().catch((err) => {
      console.warn('[Vercel Handler] Supabase init fallback:', err?.message || err);
    });
  }
  await initPromise;
  return app(req, res);
}
