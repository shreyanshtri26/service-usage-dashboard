# Service Usage Operations Dashboard

A compact operations dashboard for reviewing service traffic, reliability, latency, and tracked spend over the supplied 30-day dataset (2026-10-01 through 2026-10-30).

## Run locally

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally http://localhost:5173). The same command starts the Express API on port 3001. For a production build use `npm run build`; run automated checks with `npm test`.

## API

`GET /api/dashboard` accepts optional `service`, inclusive `from` and `to` dates in `YYYY-MM-DD` form, and `q` for service or region search. For example:

```text
/api/dashboard?service=search&from=2026-10-01&to=2026-10-30
```

The API loads and normalizes `data/service-usage.json` once at startup. Invalid ranges return HTTP 400 with a JSON error. `/api/health` reports API readiness.

## Metric definitions

- **Total requests:** sum of valid request counts.
- **Weighted error rate:** total errors divided by total requests, multiplied by 100.
- **Tracked cost:** sum of validated, non-null USD costs. Invalid costs are excluded.
- **Latest p95:** most recent available daily p95 observation in the selected period.
- **Latency trend:** the source's daily p95 observations. These are not request-level samples and are not combined into a system-wide percentile.
- **Deterioration:** for each service, compare means of valid daily p95 observations in the latest seven available dates and the prior seven. At least three observations per window are required; a warning needs both a 50% and 50 ms increase.

## Data quality decisions

- Identical `(date, normalized service, region)` records with matching metrics are removed and counted.
- Missing p95 values remain in usage totals and are omitted from latency calculations.
- Invalid/negative costs become null; the rest of the row remains usable.
- Service names are trimmed and lowercased; source labels remain available in normalized records.
- Conflicting records sharing the same key are retained and counted.
- Rows with invalid required fields, invalid dates, or impossible request/error counts are skipped.
- The unusually high `payments-api` record on 2026-10-19 is retained and disclosed for verification.

## Tests

`npm test` covers service normalization, duplicate removal, missing latency and invalid cost handling, weighted error rates, deterioration detection, stable data, and an empty filtered period.

## Trade-off

This exercise uses a small JSON source and in-memory calculations to keep setup simple. With more time, I would build a versioned ingestion pipeline with a persistent record-level audit trail and configurable alert baselines.
