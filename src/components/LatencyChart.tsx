import { useEffect, useMemo, useState } from 'react';
import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Expand, Minimize2, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { Button } from './Button';
export interface Point { date: string; service: string; p95: number | null }
interface ChartRow { date: string; [service: string]: string | number | null }
function LatencyTooltip({ active, label, rows, services }: { active?: boolean; label?: string; rows: ChartRow[]; services: string[] }) {
  if (!active || !label) return null;
  const row = rows.find(item => item.date === label);
  return <div className="latencyTooltip"><strong>{label}</strong><div className="latencyTooltipRows">{services.map((service, index) => { const value = row?.[service]; return <div key={service}><i style={{ background:`var(--c${index % 8})` }}/><span>{service.replace('-api','').replace('-',' ')}</span><b>{typeof value === 'number' ? `${value} ms` : 'No observation'}</b></div>; })}</div></div>;
}

export function LatencyChart({ points, services }: { points: Point[]; services: string[] }) {
  const rows = useMemo(() => {
    const dates = [...new Set(points.map(point => point.date))].sort();
    const byDateAndService = new Map(points.map(point => [`${point.date}|${point.service}`, point.p95]));
    return dates.map(date => {
      const row: ChartRow = { date };
      for (const service of services) row[service] = byDateAndService.get(`${date}|${service}`) ?? null;
      return row;
    });
  }, [points, services]);
  const [domain, setDomain] = useState<[number, number] | null>(null);
  const [expanded, setExpanded] = useState(false);
  const start = domain?.[0] ?? 0;
  const end = domain?.[1] ?? Math.max(0, rows.length - 1);
  const visibleCount = Math.max(1, end - start + 1);
  const adjustZoom = (factor: number) => {
    if (!rows.length) return;
    const count = Math.min(rows.length, Math.max(3, Math.round(visibleCount * factor)));
    const center = (start + end) / 2;
    let nextStart = Math.max(0, Math.round(center - (count - 1) / 2));
    let nextEnd = Math.min(rows.length - 1, nextStart + count - 1);
    nextStart = Math.max(0, nextEnd - count + 1);
    setDomain(count >= rows.length ? null : [nextStart, nextEnd]);
  };
  const visiblePoints = points.filter(point => point.p95 !== null && services.includes(point.service) && point.date >= (rows[start]?.date ?? '') && point.date <= (rows[end]?.date ?? ''));
  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setExpanded(false); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', onKeyDown); };
  }, [expanded]);

  return <div className={expanded ? 'chartModalBackdrop' : 'chartSectionWrap'} onMouseDown={event => { if (expanded && event.target === event.currentTarget) setExpanded(false); }}>
  <section className={`chartcard${expanded ? ' chartcard--modal' : ''}`} role={expanded ? 'dialog' : undefined} aria-modal={expanded || undefined} aria-label={expanded ? 'Expanded latency chart' : undefined}>
    <div className="chartheader">
      <div><h3>Latency over time</h3><p>Daily p95 observations; gaps represent missing data</p></div>
      <div className="charttools" aria-label="Chart zoom controls">
        <span className="zoomrange">{rows[start]?.date ?? '--'} to {rows[end]?.date ?? '--'}</span>
        <Button aria-label="Zoom in" title="Zoom in" disabled={visibleCount <= 3} onClick={() => adjustZoom(0.7)}><Plus size={14}/></Button>
        <Button aria-label="Zoom out" title="Zoom out" disabled={!domain} onClick={() => adjustZoom(1.5)}><Minus size={14}/></Button>
        {!expanded && <Button aria-label="Expand chart" title="Expand chart" onClick={() => setExpanded(true)}><Expand size={14}/></Button>}
        {expanded && <><Button aria-label="Reset zoom" title="Reset zoom" disabled={!domain} onClick={() => setDomain(null)}><RotateCcw size={14}/></Button><Button aria-label="Close expanded chart" title="Close" onClick={() => setExpanded(false)}><X size={15}/></Button></>}
      </div>
    </div>
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#edf0f5" vertical={false}/>
          <XAxis dataKey="date" tickFormatter={date => date.slice(5)} tickLine={false} axisLine={false} tick={{ fill:'#929bad', fontSize:11 }} minTickGap={4} type="category"/>
          <YAxis tickLine={false} axisLine={false} tick={{ fill:'#929bad', fontSize:11 }} width={42} unit=" ms"/>
          <Tooltip content={<LatencyTooltip rows={rows} services={services}/>}/>
          {services.map((service, index) => <Line key={service} type="linear" dataKey={service} name={service} stroke={`var(--c${index % 8})`} strokeWidth={2} dot={{ r:2, strokeWidth:1, fill:'#fff' }} activeDot={{ r:4 }} connectNulls={false}/>) }
        </LineChart>
      </ResponsiveContainer>
    </div>
    <div className="chartlegend">{services.map((service, index) => <span key={service}><i style={{ background:`var(--c${index % 8})` }}/>{service.replace('-api','').replace('-',' ')}</span>)}</div>
    <div className="chartfoot"><span>{visiblePoints.length} observations in view</span><span>Daily p95 observations; not a combined system percentile.</span></div>
  </section>
  </div>;
}
