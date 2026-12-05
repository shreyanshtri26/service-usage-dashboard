import type { LoadedUsage, UsageRecord } from '../data/types.js';
const mean=(values:number[])=>values.reduce((s,v)=>s+v,0)/values.length;
const round=(n:number)=>Number(n.toFixed(2));
const validIsoDate=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(`${value}T00:00:00Z`))&&new Date(`${value}T00:00:00Z`).toISOString().slice(0,10)===value;
const calendarDates=(from:string,to:string)=>{if(!from||!to)return[];const result:string[]=[];for(let day=Date.parse(`${from}T00:00:00Z`),end=Date.parse(`${to}T00:00:00Z`);day<=end;day+=86400000)result.push(new Date(day).toISOString().slice(0,10));return result;};
interface LatencyInsight { service: string; metric: 'latency'; current: number; previous: number; changePct: number; changeMs: number }
export function buildDashboard(data:LoadedUsage, query:Record<string,string|undefined>={}) {
 const all=data.records, dates=all.map(x=>x.date); const min=dates[0]??'',max=dates.at(-1)??'';
 const service=(query.service||'all').trim().toLowerCase(), from=query.from||min,to=query.to||max,q=(query.q||'').trim().toLowerCase();
 if((query.from&&!validIsoDate(from))||(query.to&&!validIsoDate(to))||Date.parse(from)>Date.parse(to)) throw new Error('Invalid date range. Use valid YYYY-MM-DD dates with from on or before to.');
 const services=[...new Set(all.map(x=>x.service))].sort();
 const filtered=all.filter(r=>(service==='all'||r.service===service)&&r.date>=from&&r.date<=to&&(!q||r.service.includes(q)||r.region.toLowerCase().includes(q)));
 const sum=(items:UsageRecord[])=>items.reduce((s,r)=>s+r.requests,0), errors=(items:UsageRecord[])=>items.reduce((s,r)=>s+r.errors,0);
 const totalRequests=sum(filtered),totalErrors=errors(filtered);
 const dailyTrend=filtered.map(r=>({date:r.date,service:r.service,p95:r.p95_ms}));
 // Keep the expanded chart independent of the page-level service selector so
 // its own service dropdown always has the readings it needs.
 const expandedDailyTrend=all.filter(r=>r.date>=from&&r.date<=to&&(!q||r.service.includes(q)||r.region.toLowerCase().includes(q))).map(r=>({date:r.date,service:r.service,p95:r.p95_ms}));
 const serviceBreakdown=services.filter(s=>service==='all'||s===service).map(s=>{const rows=filtered.filter(r=>r.service===s),req=sum(rows),err=errors(rows),cost=rows.reduce((n,r)=>n+(r.cost_usd??0),0),latest=[...rows].reverse().find(r=>r.p95_ms!==null);return {service:s,requests:req,errors:err,errorRate:req?round(err/req*100):0,trackedCostUsd:round(cost),latestP95:latest?.p95_ms??null,trend:rows.filter(r=>r.p95_ms!==null).map(r=>({date:r.date,p95:r.p95_ms}))};}).filter(x=>x.requests>0).sort((a,b)=>b.errorRate-a.errorRate);
 const insights:LatencyInsight[]=[];
 const includedServices=[...new Set(filtered.map(r=>r.service))];
 for(const s of includedServices){const rows=filtered.filter(r=>r.service===s);const days=[...new Set(rows.map(r=>r.date))].sort();if(days.length<14)continue;const latest=new Set(days.slice(-7)),previous=new Set(days.slice(-14,-7));const a=rows.filter(r=>latest.has(r.date)&&r.p95_ms!==null).map(r=>r.p95_ms as number),b=rows.filter(r=>previous.has(r.date)&&r.p95_ms!==null).map(r=>r.p95_ms as number);if(a.length<3||b.length<3)continue;const current=mean(a),prior=mean(b),change=(current-prior)/prior*100;if(change>=50&&current-prior>=50)insights.push({service:s,metric:'latency',current:round(current),previous:round(prior),changePct:round(change),changeMs:round(current-prior)});}
 insights.sort((a,b)=>b.changePct-a.changePct);
 const trendFrom=min&&from<min?min:from,trendTo=max&&to>max?max:to;
 return {meta:{from:min,to:max,services},filters:{service,from,to,q},summary:{totalRequests,totalErrors,errorRate:totalRequests?round(totalErrors/totalRequests*100):0,trackedCostUsd:round(filtered.reduce((n,r)=>n+(r.cost_usd??0),0))},dailyTrend,expandedDailyTrend,trendDates:calendarDates(trendFrom,trendTo),serviceBreakdown,insights,dataQuality:data.quality,recordCount:filtered.length};
}
