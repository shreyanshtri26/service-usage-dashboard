import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { Expand, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { Button } from './Button';
import { ServiceTrendPanel, type TrendRow } from './ServiceTrendPanel';
export interface Point { date: string; service: string; p95: number | null }
const colors = ['#6687ed','#34b7a0','#f09a52','#9b72d9','#e06a81','#4d9ec8','#a1bd50','#5272a8'];
const niceService = (service: string) => service.replace('-api','').replace('-',' ');
export function LatencyChart({ points, services }: { points: Point[]; services: string[] }) {
  const rows = useMemo(() => {
    const dates = [...new Set(points.map(point => point.date))].sort();
    const readings = new Map(points.map(point => [`${point.date}|${point.service}`, point.p95]));
    return dates.map(date => {
      const row: TrendRow = { date };
      for (const service of services) row[service] = readings.get(`${date}|${service}`) ?? null;
      return row;
    });
  }, [points, services]);
  const [domain, setDomain] = useState<[number, number] | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [hover, setHover] = useState<{ index: number; x: number; y: number; width: number; height: number } | null>(null);
  const start = Math.min(domain?.[0] ?? 0, Math.max(0, rows.length - 1));
  const end = Math.max(start, Math.min(domain?.[1] ?? Math.max(0, rows.length - 1), Math.max(0, rows.length - 1)));
  const span = end - start + 1;
  const count = Math.max(1, span);
  const visiblePoints = points.filter(point => point.p95 !== null && services.includes(point.service) && point.date >= (rows[start]?.date ?? '') && point.date <= (rows[end]?.date ?? ''));
  const resetZoom = () => setDomain(null);
  const zoom = (factor: number) => {
    if (rows.length < 2) return;
    const nextCount = Math.min(rows.length, Math.max(3, Math.round(count * factor)));
    const center = (start + end) / 2;
    let nextStart = Math.max(0, Math.round(center - (nextCount - 1) / 2));
    let nextEnd = Math.min(rows.length - 1, nextStart + nextCount - 1);
    nextStart = Math.max(0, nextEnd - nextCount + 1);
    setDomain(nextCount === rows.length ? null : [nextStart, nextEnd]);
  };
  useEffect(() => { setDomain(null); setHover(null); }, [points, services]);
  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setExpanded(false); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', onKeyDown); };
  }, [expanded]);
  const tickIndices = [...new Set([start, Math.round(start+(end-start)*.25), Math.round(start+(end-start)*.5), Math.round(start+(end-start)*.75), end])];
  const tooltip = hover ? rows[hover.index] : undefined;
  const tooltipLeft = hover ? Math.max(8, Math.min(hover.x+14, hover.width-268)) : 0;
  const tooltipTop = hover ? Math.max(8, Math.min(hover.y+10, hover.height-232)) : 0;
  const closeOnBackdrop = (event: MouseEvent<HTMLDivElement>) => { if (event.target === event.currentTarget) setExpanded(false); };
  return <div className={expanded?'chartModalBackdrop':'chartSectionWrap'} onMouseDown={expanded?closeOnBackdrop:undefined}>
    <section className={`chartcard ${expanded?'chartcard--modal':''}`} role={expanded?'dialog':undefined} aria-modal={expanded||undefined} aria-label={expanded?'Expanded latency chart':undefined}>
      <div className="chartheader"><div><h3>Service latency trends</h3><p>Daily p95 values; each service uses its own scale. Gaps mean no reading.</p></div><div className="charttools" aria-label="Chart zoom controls">
        <span className="zoomrange">{rows[start]?.date??'--'} to {rows[end]?.date??'--'}</span>
        <Button aria-label="Zoom in" title="Zoom in" disabled={count<=3} onClick={()=>zoom(.7)}><Plus size={14}/></Button>
        <Button aria-label="Zoom out" title="Zoom out" disabled={!domain} onClick={()=>zoom(1.5)}><Minus size={14}/></Button>
        {!expanded&&<Button aria-label="Expand chart" title="Expand chart" onClick={()=>setExpanded(true)}><Expand size={14}/></Button>}
        {expanded&&<><Button aria-label="Reset zoom" title="Reset zoom" disabled={!domain} onClick={resetZoom}><RotateCcw size={14}/></Button><Button aria-label="Close expanded chart" title="Close" onClick={()=>setExpanded(false)}><X size={15}/></Button></>}
      </div></div>
      <div className={`trendStage ${services.length===1?'trendStage--single':''}`} onPointerLeave={()=>setHover(null)}>
        <div className={`trendGrid ${services.length===1?'trendGrid--single':''}`}>
          {services.map((service,index)=><ServiceTrendPanel key={service} rows={rows} service={service} color={colors[index%colors.length]} start={start} end={end} hoverIndex={hover?.index??null} onHover={(hoverIndex,x,y,width,height)=>setHover({index:hoverIndex,x,y,width,height})} onLeave={()=>setHover(null)}/>) }
        </div>
        <div className="trendDateAxis">{tickIndices.map(index=><span key={index}>{rows[index]?.date.slice(5)??''}</span>)}</div>
        {hover&&tooltip&&<div className="trendTooltip" style={{left:tooltipLeft,top:tooltipTop}}><strong>{tooltip.date}</strong><div>{services.map((service,index)=>{const value=tooltip[service];return <span key={service}><i style={{background:colors[index%colors.length]}}/>{niceService(service)}<b>{typeof value==='number'?`${value} ms`:'No observation'}</b></span>})}</div></div>}
      </div>
      <div className="chartfoot"><span>{visiblePoints.length} measured p95 values in view</span><span>Per-service axes show patterns. Compare exact p95 values in the hover detail.</span></div>
    </section>
  </div>;
}
