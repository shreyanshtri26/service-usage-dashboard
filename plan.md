# Plan: Service Usage Operations Dashboard

## 1. Goal

Build a small full-stack dashboard that an operations lead can open each morning and use to answer:

1. How much traffic are the services handling?
2. Are errors or latency getting worse?
3. Where is the money going, and which service needs attention first?

The application will read the supplied 30-day JSON dataset, expose it through a small API, and present a filterable dashboard. The first priority is a correct, understandable core—not a large platform.

## 2. Scope and priorities

### Must ship (core)

- A backend API that loads and serves the supplied JSON data.
- A responsive dashboard with useful operational metrics.
- A service filter with an **All services** option.
- A clear loading, empty, and error state.
- At least two automated tests for data handling.
- One documented command to start the application after dependencies are installed.

### Target if time allows (stretches)

- Date range filter.
- Search by service or region.
- An automatically generated warning when a service's latency or error rate is deteriorating.
- A small data-quality disclosure so an operator can see which source records were corrected, ignored, or flagged.

The core must be complete before spending time on optional polish.

## 3. Proposed stack

Keep the stack familiar and avoid infrastructure that the dataset does not need.

- **Frontend:** React, TypeScript, and Vite.
- **Backend:** Node.js, TypeScript, and Express.
- **Charts:** Recharts for a compact time-series chart.
- **Development runner:** `tsx` and `concurrently` so the API and frontend start together.
- **Tests:** Node's built-in test runner with `tsx`, keeping the test setup small.

No database, authentication, queue, or deployment infrastructure is required for this exercise. The JSON file is the source of truth.

## 4. Initial dataset inspection

The supplied file covers **2026-10-01 through 2026-10-30** and contains eight service names. A regular complete dataset would have 240 service/day records. The supplied file contains data-quality issues that should be handled deliberately rather than hidden.

| Issue noticed | Planned handling |
|---|---|
| An identical `payments-api` record is repeated for `2026-10-12` | Remove the exact duplicate during ingestion. Count it in the data-quality summary. |
| `p95_ms` is `null` for two records | Keep the usage record. Exclude the missing latency value from latency averages and trend calculations; show `—` in the UI. |
| `cost_usd` is `-130.28` for `search` on `2026-10-09` | Treat that cost value as invalid (`null`) and exclude it from cost totals. Do not turn it into a positive value or silently clamp it to zero. Preserve the rest of the usage record. |
| One service value is written as `Payments-API` rather than `payments-api` | Trim and lowercase service names for grouping and filtering. Keep the original value available to the data-quality report. |
| The `Payments-API` row on `2026-10-19` has 588,035 requests and a 46 ms p95, far outside the usual `payments-api` pattern | Flag it as a possible outlier. Do not guess that it belongs to another service and do not delete it. Retain it in totals, but make the data-quality warning visible so the operator knows to verify the source. |
| Records are not consistently sorted by date | Sort normalized records by date, then service, before calculating trends or returning them. |

### Data-handling rules

- Parse the JSON once when the server starts. Fail with a clear startup error if the file is missing or the top-level value is not an array.
- Validate required fields: `date`, `service`, `region`, `requests`, and `errors`.
- Require dates to be valid ISO `YYYY-MM-DD` dates.
- Require `requests` and `errors` to be finite, non-negative numbers, with `errors <= requests`.
- Allow `p95_ms` to be `null`; otherwise it must be a finite, non-negative number.
- Allow `cost_usd` to be `null`; otherwise it must be a finite, non-negative number.
- Drop a row only when required fields make it unusable. For an invalid optional metric, retain the row and set only that metric to `null`.
- Normalize service names with `trim().toLowerCase()`.
- Remove exact duplicate records using the normalized `(date, service, region)` key and matching metric values. If two records share the key but have different metric values, retain and flag the conflict instead of silently choosing one.
- Record counts for skipped rows, removed duplicates, missing latency, invalid cost, normalized service labels, and flagged outliers.
- Keep data cleaning in one module so API routes and tests use the same rules.

## 5. Dashboard experience

Design for a quick morning scan. The page should make the important changes visible before the operator has to inspect individual rows.

### Page structure

1. **Header** — `Service Usage`, selected reporting period, and a short description of the data range.
2. **Filter row** — service selector (required), date range (stretch), and search input (stretch).
3. **KPI cards** — three clear numbers recalculated for the active filters:
   - **Total requests:** sum of requests in the selected period.
   - **Error rate:** total errors divided by total requests, expressed as a percentage. This must be weighted from totals, not calculated as an unweighted average of daily percentages.
   - **Tracked cost:** sum of valid `cost_usd` values only, formatted as USD. Make it clear that invalid/missing cost values are excluded.
4. **Operational insight** — a warning when a service is deteriorating, with the service name, metric, comparison period, and change. If there is no meaningful warning, show a neutral all-clear/“No significant deterioration detected” state rather than an empty card.
5. **Trend chart** — show daily p95 latency for a selected service. With **All services** selected, show service-level trends or a clearly labelled per-service comparison; do not calculate an unweighted average of unrelated service p95 values and present it as a system-wide p95.
6. **Service table** — one row per service, with requests, weighted error rate, valid cost, latest available p95, and a trend/status indicator. Sort the table by the most actionable signal (for example, highest error rate or worsening latency).
7. **Data quality details** — a compact expandable note listing the corrections and exclusions applied during ingestion.

### Filter behaviour

- Default to **All services** and the full date range in the dataset.
- Changing the service filter updates KPI cards, trend data, table values, and insights together.
- Date filtering is inclusive of both selected dates.
- Search should match normalized service name and region and should combine with the other filters.
- If filters return no rows, show a helpful empty state and a one-click way to clear filters.

### Metric definitions

Use precise labels to avoid implying that the source contains more information than it does.

- **Total requests:** sum of the `requests` field.
- **Error rate:** `sum(errors) / sum(requests) * 100`.
- **Tracked cost:** sum of non-null, validated `cost_usd` values.
- **Latest p95:** the most recent non-null `p95_ms` observation within the selected period for that service.
- **Latency trend:** daily `p95_ms` observations for one service. Missing values create gaps; do not interpolate them as real measurements.

The input contains daily p95 values, not request-level latency samples. Do not describe an average of these values as the true combined system p95.

## 6. Deterioration insight

Implement a small, deterministic rule rather than an opaque score.

- For each service, compare the mean of its valid daily p95 observations in the latest seven available days with the mean in the preceding seven available days.
- Raise a latency warning when the latest-period average is at least **50% higher** and at least **50 ms higher** than the previous-period average.
- Apply a similar period-over-period comparison to weighted error rate only if there are enough valid requests in both periods. Keep the threshold explicit in code and in the UI copy.
- Require at least three valid daily observations in each comparison window. Otherwise, report insufficient data and do not create a warning.
- Rank warnings by percentage deterioration, while displaying the absolute values as well.

The supplied data shows a strong Search latency increase near the end of the period. The dashboard should make this trend discoverable without hardcoding the service name or a pre-written warning. The rule should find it from the records.

## 7. API design

One filtered endpoint is sufficient for this exercise.

### `GET /api/dashboard`

Optional query parameters:

- `service`: normalized service name; omit or use `all` for every service.
- `from`: inclusive ISO date.
- `to`: inclusive ISO date.
- `q`: optional search string for service or region.

Example:

```http
GET /api/dashboard?service=search&from=2026-10-01&to=2026-10-30
```

The response should contain:

```json
{
  "meta": {
    "from": "2026-10-01",
    "to": "2026-10-30",
    "services": ["auth-api", "ledger", "media-resize", "notifications", "payments-api", "reports", "search", "web-gateway"]
  },
  "filters": {
    "service": "search",
    "from": "2026-10-01",
    "to": "2026-10-30",
    "q": ""
  },
  "summary": {
    "totalRequests": 0,
    "totalErrors": 0,
    "errorRate": 0,
    "trackedCostUsd": 0
  },
  "dailyTrend": [],
  "serviceBreakdown": [],
  "insights": [],
  "dataQuality": {
    "removedDuplicates": 0,
    "missingLatencyValues": 0,
    "invalidCostValues": 0,
    "normalizedServiceLabels": 0,
    "flaggedOutliers": 0
  }
}
```

The numbers above are response-shape examples, not hardcoded dashboard values. Return the actual values calculated from the normalized dataset.

### API behaviour

- Validate query dates and reject invalid ranges with HTTP 400 and a readable message.
- Return consistent JSON errors; do not expose stack traces to the browser.
- Calculate filters, summaries, trends, and insights on the server so the frontend does not duplicate business logic.
- Use a Vite development proxy for `/api` so the browser can call the API without hardcoded local origins.
- Add a small `/api/health` endpoint only if it is useful for confirming the server is running; it is not a core requirement.

## 8. Suggested project structure

```text
service-usage-dashboard/
├── data/
│   └── service-usage.json
├── server/
│   ├── data/
│   │   ├── loadUsage.ts
│   │   ├── normalizeUsage.ts
│   │   └── normalizeUsage.test.ts
│   ├── analytics/
│   │   ├── buildDashboard.ts
│   │   └── buildDashboard.test.ts
│   ├── routes/
│   │   └── dashboard.ts
│   └── index.ts
├── src/
│   ├── components/
│   │   ├── FilterBar.tsx
│   │   ├── MetricCard.tsx
│   │   ├── InsightBanner.tsx
│   │   ├── LatencyChart.tsx
│   │   ├── ServiceTable.tsx
│   │   └── DataQualityDetails.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── styles.css
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── README.md
└── plan.md
```

Keep types close to the data/analytics modules or in a shared `types.ts` file. Avoid creating layers that do not add clarity for this small application.

## 9. Implementation sequence and time budget

Target approximately 60 minutes. Time is a guide; finish the core before optional features.

| Time | Work | Done when |
|---|---|---|
| 0–5 min | Inspect the JSON, confirm field names and rough edges, choose metrics | Data rules and three KPI definitions are clear |
| 5–12 min | Scaffold Vite React app and Express API; add the combined dev command | Frontend and API start locally |
| 12–22 min | Implement normalization, validation, duplicate handling, and tests | Clean records and data-quality counts are available |
| 22–30 min | Implement analytics and `/api/dashboard` | Endpoint returns filtered metrics and trend data |
| 30–46 min | Build dashboard, service filter, KPI cards, chart, and table | Core page works for All services and one selected service |
| 46–52 min | Add deterioration insight, then date/search filters if time remains | Search degradation can be spotted; optional filters work if completed |
| 52–57 min | Run tests, build, and manually check loading/error/empty/filter states | No obvious runtime or calculation errors |
| 57–60 min | Write README, document data decisions and one trade-off, prepare public repo | Another person can clone and run it |

If time becomes tight, omit search, date filtering, and visual polish before compromising data correctness, the service filter, or the run instructions.

## 10. Tests and manual verification

At minimum, add automated tests for the data-handling paths that could mislead an operator.

### Automated tests

1. **Normalization test:** service names are trimmed/lowercased and an identical date/service/region row is counted and removed once.
2. **Missing/invalid metric test:** a `null` p95 remains a valid usage row but is excluded from latency calculations; a negative cost is excluded from cost totals without discarding requests/errors.
3. **Analytics test:** error rate is calculated from total errors divided by total requests, not by averaging row percentages.
4. **Insight test:** a synthetic service with a sustained p95 increase across the two seven-day windows produces a warning; stable data does not.

If time permits, add an API test for valid filters and invalid date ranges.

### Manual checks

- Start the app using the documented command.
- Load the page with **All services** selected.
- Select each service and confirm all visible values update.
- Confirm the service list has eight canonical names, not a separate `Payments-API` option.
- Confirm missing p95 displays as unavailable and does not become zero.
- Confirm the negative cost does not reduce total spend.
- Confirm the duplicate does not inflate request or error totals.
- Confirm the outlier is disclosed and retained rather than silently reassigned.
- Confirm Search's worsening latency is identified by the general insight rule.
- Test a date range with no data and verify the empty state.
- Run tests and a production build before pushing.

## 11. Run and submission requirements

### Local run

After cloning the repository and installing dependencies:

```bash
npm install
npm run dev
```

`npm run dev` must start both the Express API and Vite frontend. Print the local frontend URL in the terminal or document it in the README.

Also provide:

```bash
npm test
npm run build
```

### Public repository checklist

- [ ] Repository is public.
- [ ] Supplied dataset is included in the repository under `data/`.
- [ ] No secrets, credentials, private URLs, or employer code are committed.
- [ ] `.gitignore` excludes `node_modules`, build output, local environment files, and logs.
- [ ] README includes the project purpose, stack, setup/run steps, API endpoint, metric definitions, and data-quality decisions.
- [ ] Tests pass and production build completes.
- [ ] The final commit contains only files needed to run and understand the submission.

## 12. README notes to include

The README should briefly explain:

- What the dashboard helps an operations lead decide.
- How to install and run it.
- Which API endpoint powers the dashboard.
- How total requests, error rate, tracked cost, and p95 trend are calculated.
- Which data-quality issues were found and exactly how each was handled.
- What automated tests cover.
- One thing that would be changed with more time.

## 13. One trade-off and what I would change

**Trade-off:** Keep the dataset in a JSON file and calculate summaries in memory. This is appropriate for a fixed, small exercise dataset and keeps setup to one local application command. It is not intended to support live ingestion or a large history.

**What I would change with more time:** Add a proper ingestion pipeline with a versioned schema and a persisted data-quality/audit report. That would let an operator trace every rejected, corrected, or suspicious record back to its source instead of relying on an in-memory summary. I would also add historical baselines and configurable service-specific alert thresholds after confirming the team's operational SLOs.

---

## Definition of done

The submission is ready when a reviewer can clone the public repository, install dependencies, run `npm run dev`, open the dashboard, filter by service, understand the three headline metrics, see the Search latency deterioration, inspect the data-quality decisions, run the tests, and find the one stated trade-off in the README.
