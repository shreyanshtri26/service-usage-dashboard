import { describe, it } from 'node:test'; import assert from 'node:assert/strict'; import { buildDashboard } from './buildDashboard.js'; import type { LoadedUsage, UsageRecord } from '../data/types.js';
const make=(date:string,service='search',p95=100,requests=100,errors=1):UsageRecord=>({date,service,originalService:service,region:'eu-west-1',requests,errors,p95_ms:p95,cost_usd:10});
const data=(records:UsageRecord[]):LoadedUsage=>({records,quality:{skippedRows:0,removedDuplicates:0,missingLatencyValues:0,invalidCostValues:0,normalizedServiceLabels:0,flaggedOutliers:0,conflicts:0,outlierRecords:[]}});
describe('buildDashboard',()=>{
 it('weights error rate by requests',()=>{const r=buildDashboard(data([make('2026-10-01','a',100,1,1),make('2026-10-02','a',100,999,0)]));assert.equal(r.summary.errorRate,0.1);});
 it('finds sustained latency deterioration and suppresses stable data',()=>{const dates=Array.from({length:14},(_,i)=>`2026-10-${String(i+1).padStart(2,'0')}`);const changed=dates.map((d,i)=>make(d,'search',i<7?100:180));const stable=dates.map(d=>make(d,'steady',100));assert.equal(buildDashboard(data(changed)).insights[0].service,'search');assert.equal(buildDashboard(data(stable)).insights.length,0);});
 it('returns empty filtered results',()=>{const r=buildDashboard(data([make('2026-10-01')]),{service:'search',from:'2026-10-20',to:'2026-10-25'});assert.equal(r.recordCount,0);});
 it('rejects invalid dates and reversed date ranges',()=>{assert.throws(()=>buildDashboard(data([]),{from:'bad'}));assert.throws(()=>buildDashboard(data([]),{from:'2026-10-10',to:'2026-10-01'}));});
});
