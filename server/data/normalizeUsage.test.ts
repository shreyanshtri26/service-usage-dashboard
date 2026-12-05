import { describe, it } from 'node:test'; import assert from 'node:assert/strict'; import { normalizeUsage } from './normalizeUsage.js';
const row=(o={})=>({date:'2026-10-01',service:' Payments-API ',region:'us-east-1',requests:100,errors:2,p95_ms:80,cost_usd:10,...o});
describe('normalizeUsage',()=>{
 it('canonicalizes services and removes exact duplicate keys',()=>{const x=normalizeUsage([row(),row({service:'payments-api'})]);assert.equal(x.records.length,1);assert.equal(x.records[0].service,'payments-api');assert.equal(x.quality.removedDuplicates,1);assert.equal(x.quality.normalizedServiceLabels,1);});
 it('retains usage with missing latency and excludes negative cost',()=>{const x=normalizeUsage([row({p95_ms:null,cost_usd:-3})]);assert.equal(x.records.length,1);assert.equal(x.records[0].p95_ms,null);assert.equal(x.records[0].cost_usd,null);assert.equal(x.quality.invalidCostValues,1);});
 it('retains invalid optional latency as unavailable and skips invalid required rows',()=>{const x=normalizeUsage([row({p95_ms:-1}),row({date:'2026-02-30'}),row({errors:101})]);assert.equal(x.records.length,1);assert.equal(x.records[0].p95_ms,null);assert.equal(x.quality.missingLatencyValues,1);assert.equal(x.quality.skippedRows,2);});
});
