import { useMemo, useState } from 'react';
import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Brush } from 'recharts';
import { Maximize2, Minus, Plus } from 'lucide-react';
import { Button } from './Button';
export interface Point { date: string; service: string; p95: number | null }
interface ChartRow { date: string; [service: string]: string | number | null }
function LatencyTooltip({ active, label, payload }: { active?: boolean; label?: string; payload?: { dataKey: string; value: number | null; color: string }[] }) {
  if (!active || !payload?.length) return null;
  return <div className="latencyTooltip"><strong>{label}</strong><div className="latencyTooltipRows">{payload.map(item => <div key={item.dataKey}><i style={{ background: item.color }}/><span>{item.dataKey.replace('-api','').replace('-',' ')}</span><b>{item.value == null ? 'No observation' : `${item.value} ms`}</b></div>)}</div></div>;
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
  const setBrushDomain = (range?: { startIndex?: number; endIndex?: number }) => {
    if (range?.startIndex === undefined || range.endIndex === undefined) return;
    setDomain(range.startIndex === 0 && range.endIndex === rows.length - 1 ? null : [range.startIndex, range.endIndex]);
  };
  const visiblePoints = points.filter(point => point.p95 !== null && services.includes(point.service) && point.date >= (rows[start]?.date ?? '') && point.date <= (rows[end]?.date ?? ''));

  return <section className="chartcard">
    <div className="chartheader">
      <div><h3>Latency over time</h3><p>Daily p95 observations; gaps represent missing data</p></div>
      <div className="charttools" aria-label="Chart zoom controls">
        <span className="zoomrange">{rows[start]?.date ?? '--'} to {rows[end]?.date ?? '--'}</span>
        <Button aria-label="Zoom in" title="Zoom in" disabled={visibleCount <= 3} onClick={() => adjustZoom(0.7)}><Plus size={14}/></Button>
        <Button aria-label="Zoom out" title="Zoom out" disabled={!domain} onClick={() => adjustZoom(1.5)}><Minus size={14}/></Button>
        <Button aria-label="Reset zoom" title="Reset zoom" disabled={!domain} onClick={() => setDomain(null)}><Maximize2 size={14}/></Button>
      </div>
    </div>
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#edf0f5" vertical={false}/>
          <XAxis dataKey="date" tickFormatter={date => date.slice(5)} tickLine={false} axisLine={false} tick={{ fill:'#929bad', fontSize:11 }} minTickGap={30} type="category"/>
          <YAxis tickLine={false} axisLine={false} tick={{ fill:'#929bad', fontSize:11 }} width={42} unit=" ms"/>
          <Tooltip content={<LatencyTooltip/>}/>
          {services.map((service, index) => <Line key={service} type="monotone" dataKey={service} name={service} stroke={`var(--c${index % 8})`} strokeWidth={2} dot={false} activeDot={{ r:4 }} connectNulls={false}/>) }
          {rows.length > 1 && <Brush dataKey="date" height={22} startIndex={start} endIndex={end} onChange={setBrushDomain} travellerWidth={8} stroke="#7189d5" fill="#f3f5fa" tickFormatter={date => date.slice(8)}/>}
        </LineChart>
      </ResponsiveContainer>
    </div>
    <div className="chartlegend">{services.map((service, index) => <span key={service}><i style={{ background:`var(--c${index % 8})` }}/>{service.replace('-api','').replace('-',' ')}</span>)}</div>
    <div className="chartfoot"><span>{visiblePoints.length} observations in view</span><span>Daily p95 observations; not a combined system percentile.</span></div>
  </section>;
}
