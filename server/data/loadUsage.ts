import { normalizeUsage } from './normalizeUsage.js';
import type { LoadedUsage } from './types.js';

export async function getServiceUsage(
  url = process.env.SERVICE_USAGE_DATA_URL,
  fetchImpl: typeof fetch = fetch,
): Promise<unknown[]> {
  if (!url) throw new Error('SERVICE_USAGE_DATA_URL is missing. Set it in the project .env file.');

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    throw new Error(`Unable to fetch service usage dataset from ${url}: ${(error as Error).message}`);
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText} for ${url}`);
  }

  const raw: unknown = await response.json();
  if (!Array.isArray(raw)) throw new Error('Usage dataset must contain a top-level JSON array.');
  return raw;
}

export async function loadUsage(
  url = process.env.SERVICE_USAGE_DATA_URL,
  fetchImpl: typeof fetch = fetch,
): Promise<LoadedUsage> {
  return normalizeUsage(await getServiceUsage(url, fetchImpl));
}
