# Service Usage Operations Dashboard

A full stack dashboard for an operations lead to review service traffic, reliability, latency, and tracked spend across the supplied dataset. The page includes a service selector, inclusive date range, service/region search, three summary metrics, a latency trend, an automatically detected deterioration insight, a service breakdown, and expandable data quality notes.

## Run locally

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Set `SERVICE_USAGE_DATA_URL` in `.env` to the dataset JSON URL. `.env.example` contains the supplied URL. The JSON is fetched by the API at startup and kept in memory; it is not copied into a local data folder. If the upstream URL is unavailable, API startup fails with an error. The API does not periodically refresh data, so restart it after the upstream dataset changes.

Open the Vite URL printed in the terminal (normally http://localhost:5173). The same command starts the Express API on port 3001. Build for production with `npm run build`; run the automated checks with `npm test`.

## Production deployment

The dashboard is deployed at [https://serviceusage.vercel.app/](https://serviceusage.vercel.app/). Vercel serves the Vite build and the `/api/dashboard` and `/api/health` serverless functions. The Vercel project has `SERVICE_USAGE_DATA_URL` configured for production; keep the source URL in the environment rather than hard-coding it into application code. To deploy another production build from a linked checkout, run `vercel deploy --prod`.

## API

`GET /api/dashboard` accepts optional query parameters:

- `service`: normalized service name, or `all` (default).
- `from`, `to`: inclusive dates in `YYYY-MM-DD` format.
- `q`: case-insensitive search across service names and regions.

Example:

```text
/api/dashboard?service=search&from=2026-10-01&to=2026-10-30
```

Invalid or reversed date ranges return HTTP 400 with a JSON error. `/api/health` reports API readiness.

## Metrics and chart behavior

- **Total requests:** sum of valid request counts in the selected filters.
- **Weighted error rate:** total errors divided by total requests, multiplied by 100. It is weighted from totals, not averaged from daily percentages.
- **Tracked cost:** sum of validated, non-null USD costs. Missing and invalid costs are excluded.
- **Latest p95:** most recent non-null daily p95 observation for each service in the selected range.
- **Latency trend:** source daily p95 observations. A `null` p95 remains missing, is not changed to zero, and displays as “No value” in the chart tooltip. Missing calendar days are kept as gaps. These observations are not request-level samples and are not combined into a system-wide percentile.
- **Expanded chart:** its service selector can show any service even when the dashboard-level selector is set to one service. The shared y-axis scales to the visible readings.
- **Deterioration insight:** compares the means of valid p95 readings in the latest seven available dates with the preceding seven. At least three observations in each window are required; an alert requires both a 50% and 50 ms increase.

## Data quality decisions

- Identical `(date, normalized service, region)` rows with matching metrics are removed and counted.
- Missing p95 values remain in request/error totals and are excluded only from latency calculations. Invalid p95 values are also treated as unavailable.
- Negative or otherwise invalid costs become null; the rest of the usage row is retained.
- Service labels are trimmed and lowercased for grouping; original labels are retained in normalized records.
- Conflicting records with the same key are kept and counted instead of silently selecting one.
- Rows with invalid required fields, invalid dates, or impossible request/error counts are skipped.
- The unusually high `payments-api` record on 2026-10-19 is retained in totals and disclosed for source verification.

## Tests and manual checks

`npm test` currently runs 17 checks covering dataset fetch behavior, HTTP and JSON-shape errors, normalization, duplicate/conflict handling, null latency and invalid costs, weighted error rates, deterioration detection, filters, date validation, missing calendar dates, expanded chart data, and chart axis scaling.

For a manual check, start with `npm run dev`, select each service, change the date range, search by service and region, and expand the chart to switch its service selector. Confirm the example `media-resize` record remains included in usage totals while its missing p95 is shown as unavailable. Then run `npm test` and `npm run build`.

## Trade-off and next improvement

This exercise fetches a small JSON source once and calculates summaries in memory to keep setup simple. With more time, I would add a persistent, record-level ingestion audit trail with a refresh action and last-successful-fetch time, then add configurable alert baselines after confirming operational SLOs.
