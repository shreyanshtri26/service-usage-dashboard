import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildDashboard } from '../server/analytics/buildDashboard.js';
import { loadUsage } from '../server/data/loadUsage.js';
import type { LoadedUsage } from '../server/data/types.js';

interface VercelRequest extends IncomingMessage { method?: string; }
interface VercelResponse extends ServerResponse {
  status(code: number): this;
  json(body: unknown): void;
}

let usagePromise: Promise<LoadedUsage> | undefined;
function getUsage() {
  if (!usagePromise) {
    usagePromise = loadUsage().catch(error => {
      usagePromise = undefined;
      throw error;
    });
  }
  return usagePromise;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const url = new URL(req.url ?? '/', `https://${req.headers.host ?? 'localhost'}`);
  const query: Record<string, string | undefined> = {};
  for (const key of ['service', 'from', 'to', 'q']) {
    const values = url.searchParams.getAll(key);
    if (values.length > 1) return res.status(400).json({ error: `Use only one ${key} query parameter.` });
    query[key] = values[0];
  }

  try {
    return res.status(200).json(buildDashboard(await getUsage(), query));
  } catch (error) {
    const message = (error as Error).message;
    const status = message.startsWith('Invalid date range') ? 400 : 502;
    return res.status(status).json({ error: message });
  }
}
