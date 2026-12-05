import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getServiceUsage, loadUsage } from './loadUsage.js';

const row = { date:'2026-10-01', service:' Search ', region:'us-east-1', requests:12, errors:1, p95_ms:null, cost_usd:2 };

describe('getServiceUsage', () => {
  it('fetches JSON once with the expected request headers', async () => {
    let requestedUrl = '';
    let requestedInit: RequestInit | undefined;
    const fetchMock: typeof fetch = async (input, init) => {
      requestedUrl = String(input);
      requestedInit = init;
      return new Response(JSON.stringify([row]), { status:200, headers:{'content-type':'application/json'} });
    };
    const rows = await getServiceUsage('https://example.test/usage.json', fetchMock);
    assert.equal(requestedUrl, 'https://example.test/usage.json');
    assert.equal(requestedInit?.method, 'GET');
    assert.equal(new Headers(requestedInit?.headers).get('Accept'), 'application/json');
    assert.deepEqual(rows, [row]);
  });

  it('reports HTTP and invalid JSON shape errors clearly', async () => {
    const httpError: typeof fetch = async () => new Response('no', {status:503, statusText:'Unavailable'});
    const invalidShape: typeof fetch = async () => new Response('{"items":[]}', {status:200});
    await assert.rejects(getServiceUsage('https://example.test/data', httpError), /HTTP 503 Unavailable/);
    await assert.rejects(getServiceUsage('https://example.test/data', invalidShape), /top-level JSON array/);
    await assert.rejects(getServiceUsage(undefined, httpError), /SERVICE_USAGE_DATA_URL is missing/);
  });

  it('normalizes fetched records with the shared data rules', async () => {
    const fetchMock: typeof fetch = async () => new Response(JSON.stringify([row]), {status:200});
    const result = await loadUsage('https://example.test/data', fetchMock);
    assert.equal(result.records[0].service, 'search');
    assert.equal(result.records[0].p95_ms, null);
    assert.equal(result.quality.normalizedServiceLabels, 1);
  });
});
