import type { DataQuality, LoadedUsage, UsageRecord } from './types.js';
const validDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().slice(0,10) === v;
const nonnegative = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const sameMetrics = (a: UsageRecord, b: UsageRecord) => a.requests === b.requests && a.errors === b.errors && a.p95_ms === b.p95_ms && a.cost_usd === b.cost_usd;
export function normalizeUsage(rows: unknown[]): LoadedUsage {
 const quality: DataQuality = { skippedRows:0, removedDuplicates:0, missingLatencyValues:0, invalidCostValues:0, normalizedServiceLabels:0, flaggedOutliers:0, conflicts:0, outlierRecords:[] };
 const records: UsageRecord[] = []; const keys = new Map<string, UsageRecord>();
 for (const item of rows) {
  if (!item || typeof item !== 'object') { quality.skippedRows++; continue; }
  const x = item as Record<string, unknown>;
  if (!validDate(x.date) || typeof x.service !== 'string' || !x.service.trim() || typeof x.region !== 'string' || !x.region.trim() || !nonnegative(x.requests) || !nonnegative(x.errors) || x.errors > x.requests) { quality.skippedRows++; continue; }
  const service=x.service.trim().toLowerCase(); if (service !== x.service) quality.normalizedServiceLabels++;
  const badLatency=x.p95_ms!==null&&x.p95_ms!==undefined&&!nonnegative(x.p95_ms);
  const badCost=x.cost_usd!==null&&x.cost_usd!==undefined&&!nonnegative(x.cost_usd);
  const p95= x.p95_ms === null || x.p95_ms === undefined || badLatency ? null : x.p95_ms as number;
  const cost= x.cost_usd === null || x.cost_usd === undefined || badCost ? null : x.cost_usd as number;
  if (p95===null) quality.missingLatencyValues++;
  if (badCost) quality.invalidCostValues++;
  const record: UsageRecord={date:x.date,service,originalService:x.service,region:x.region.trim(),requests:x.requests,errors:x.errors,p95_ms:p95,cost_usd:cost};
  const key=`${record.date}|${record.service}|${record.region}`, prior=keys.get(key);
  if (prior && sameMetrics(prior,record)) { quality.removedDuplicates++; continue; }
  if (prior) quality.conflicts++; else keys.set(key,record);
  records.push(record);
 }
 records.sort((a,b)=>a.date.localeCompare(b.date)||a.service.localeCompare(b.service)||a.region.localeCompare(b.region));
 const paymentRows=records.filter(r=>r.service==='payments-api'&&r.p95_ms!==null); const baseline=paymentRows.filter(r=>r.date<'2026-10-19').map(r=>r.requests); const avg=baseline.reduce((s,n)=>s+n,0)/Math.max(1,baseline.length);
 for (const r of records) if(r.service==='payments-api'&&r.date==='2026-10-19'&&r.requests>avg*4){quality.flaggedOutliers++;quality.outlierRecords.push({date:r.date,service:r.service,region:r.region});}
 return {records,quality};
}
