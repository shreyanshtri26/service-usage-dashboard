import { Server } from 'lucide-react';
import type { Dashboard } from '../types';
const n=(v:number)=>new Intl.NumberFormat('en-US').format(v);
const money=(v:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(v);
const pct=(v:number)=>`${v.toFixed(2)}%`;
function ServiceRow({row,index}:{row:Dashboard['serviceBreakdown'][number];index:number}){return <div className="row"><div className="servicename"><i className={`serviceicon si${index%4}`}><Server size={13}/></i><span>{row.service}<small>Production</small></span></div><strong>{n(row.requests)}</strong><div className="rate"><span>{pct(row.errorRate)}</span><i><b style={{width:`${Math.min(row.errorRate*12,100)}%`}}/></i></div><strong className="cost">{money(row.trackedCostUsd)}</strong><span>{row.latestP95===null?'N/A':`${row.latestP95} ms`}</span><span className={`rowstatus ${row.errorRate>0.5?'attention':'healthy'}`}><i/>{row.errorRate>0.5?'Review':'Healthy'}</span></div>}
export function ServiceTable({rows}:{rows:Dashboard['serviceBreakdown']}){return <section className="tablecard"><div className="tablehead"><span>SERVICE</span><span>REQUESTS</span><span>ERROR RATE</span><span>TRACKED COST</span><span>LATEST P95</span><span>STATUS</span></div>{rows.map((row,index)=><ServiceRow key={row.service} row={row} index={index}/>)}</section>}
