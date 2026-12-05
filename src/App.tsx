import { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, CheckCircle2, DollarSign, Filter, RefreshCw, Search, Server, Zap } from 'lucide-react';
import { Button } from './components/Button';
import { MetricCard } from './components/MetricCard';
import { SectionTitle } from './components/SectionTitle';
import { EmptyState } from './components/EmptyState';
import { DataQualityDetails } from './components/DataQualityDetails';
import { ServiceTable } from './components/ServiceTable';
import { LatencyChart } from './components/LatencyChart';
import { InsightBanner } from './components/InsightBanner';
import type { Dashboard } from './types';
const n=(v:number)=>new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(v);
const money=(v:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(v);
const pct=(v:number)=>`${v.toFixed(2)}%`;
export default function App(){
 const [data,setData]=useState<Dashboard|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[service,setService]=useState('all'),[from,setFrom]=useState(''),[to,setTo]=useState(''),[q,setQ]=useState('');
 const url=useMemo(()=>{const p=new URLSearchParams({service});if(from)p.set('from',from);if(to)p.set('to',to);if(q)p.set('q',q);return `/api/dashboard?${p}`},[service,from,to,q]);
 useEffect(()=>{let live=true;setLoading(true);fetch(url).then(async r=>{if(!r.ok)throw new Error((await r.json()).error||'Could not load dashboard');return r.json()}).then((d:Dashboard)=>{if(live){setData(d);setError('')}}).catch(e=>live&&setError(e.message)).finally(()=>live&&setLoading(false));return()=>{live=false}},[url]);
 const clear=()=>{setService('all');setFrom('');setTo('');setQ('')};
 return <main className="shell">
  <header className="top"><div className="brand"><div className="brandmark"><Activity size={19}/></div><span>OPS<span className="muted"> / INSIGHTS</span></span></div><div className="topright"><span className="live"><i/> LIVE DATA</span><span className="date">{data?`${data.meta.from} — ${data.meta.to}`:'30 day reporting window'}</span><div className="avatar">OL</div></div></header>
  <section className="intro"><div><div className="eyebrow"><span>OPERATIONS OVERVIEW</span><span className="eyeline"/></div><h1>Service usage</h1><p>A clear view of traffic, reliability, and spend across your services.</p></div><div className="updated"><span className="pulse"/> Data refreshed on request <span className="sep">·</span> 30 day window</div></section>
  <section className="filters"><div className="filterlabel"><Filter size={15}/> FILTERS</div><label className="selectwrap"><span>Service</span><select value={service} onChange={e=>setService(e.target.value)}><option value="all">All services</option>{(data?.meta.services||[]).map(x=><option key={x} value={x}>{x}</option>)}</select></label><label className="datefield"><span>From</span><input type="date" min={data?.meta.from} max={to||data?.meta.to} value={from||data?.meta.from||''} onChange={e=>setFrom(e.target.value)}/></label><label className="datefield"><span>To</span><input type="date" min={from||data?.meta.from} max={data?.meta.to} value={to||data?.meta.to||''} onChange={e=>setTo(e.target.value)}/></label><label className="search"><Search size={15}/><input placeholder="Search service or region" value={q} onChange={e=>setQ(e.target.value)}/></label><Button onClick={clear}>Clear</Button></section>
  {error&&<section className="error"><AlertTriangle size={18}/><div><b>We couldn’t load service data</b><p>{error}</p></div><Button onClick={()=>{setError('');setLoading(true);fetch(url).then(r=>r.json()).then(setData).catch(e=>setError(e.message)).finally(()=>setLoading(false))}}><RefreshCw size={14}/> Retry</Button></section>}
  {loading&&!data?<div className="loading"><span className="spinner"/> Loading operational data…</div>:data&&<>
   {data.recordCount===0?<EmptyState title="No records match these filters" description="Try a wider date range or clear the current filters." action={<Button variant="primary" onClick={clear}>Clear all filters</Button>}/>:<>
    <section className="kpis"><MetricCard label="TOTAL REQUESTS" value={n(data.summary.totalRequests)} icon={<Zap size={17}/>} tone="blue" note={<><span className="positive"><ArrowUpRight size={13}/> Throughput</span> across selected period</>}><div className="spark bluebg">{['30%','46%','38%','65%','55%','78%','68%','92%','76%'].map((h,i)=><span key={i} style={{height:h}}/>)}</div></MetricCard><MetricCard label="WEIGHTED ERROR RATE" value={pct(data.summary.errorRate)} icon={<AlertTriangle size={17}/>} tone="orange" note={<>{n(data.summary.totalErrors)} errors / {n(data.summary.totalRequests)} requests</>}><div className="mini-bar"><i style={{width:`${Math.min(data.summary.errorRate*10,100)}%`}}/></div><span className="barlabel">Errors ÷ total requests</span></MetricCard><MetricCard label="TRACKED COST" value={money(data.summary.trackedCostUsd)} icon={<DollarSign size={17}/>} tone="green" note={<>Validated spend · invalid or missing costs excluded</>}><div className="costfoot"><span><i className="dot greenDot"/> COST TRACKED</span><span><CheckCircle2 size={13}/> DATA VALIDATED</span></div></MetricCard></section>
    <InsightBanner insights={data.insights}/><SectionTitle icon={<Activity size={16}/>} title="Performance trends" right={<>Daily p95 latency <i/> values in milliseconds</>}/><LatencyChart points={data.dailyTrend} services={service==='all'?data.meta.services:[service]}/><SectionTitle icon={<Server size={16}/>} title="Service breakdown" detail={`${data.serviceBreakdown.length} SERVICES`} right={<>Sorted by weighted error rate <ArrowDownRight size={13}/></>}/><ServiceTable rows={data.serviceBreakdown} serviceCount={data.meta.services.length}/><DataQualityDetails quality={data.dataQuality}/>
   </>}
   <footer><span>OPS<span className="muted"> / INSIGHTS</span></span><span>Built for operational clarity <i/> Dataset: 01—30 Oct 2026</span><span>API <b className="apiok"><i/> HEALTHY</b></span></footer>
  </>}
 </main>;
}
