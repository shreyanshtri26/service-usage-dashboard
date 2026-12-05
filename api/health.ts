import type { IncomingMessage, ServerResponse } from 'node:http';

interface VercelRequest extends IncomingMessage { method?: string; }
interface VercelResponse extends ServerResponse {
  status(code: number): this;
  json(body: unknown): void;
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  return res.status(200).json({ ok: true });
}
