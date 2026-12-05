import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { LineChart } from '@mui/x-charts/LineChart';
import { Expand, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { Button } from './Button';

export interface Point { date: string; service: string; p95: number | null }

const colors = ['#6687ed','#34b7a0','#f09a52','#9b72d9','#e06a81','#4d9ec8','#a1bd50','#5272a8'];
const niceService = (service: string) => service.replace('-api','').replaceAll('-',' ');
const formatDate = (date: string) => date.slice(5);

export function LatencyChart({ points, services }: { points: Point[]; services: string[] }) {
  const dates = useMemo(() => [...new Set(points.map(point => point.date))].sort(), [points]);
  const readings = useMemo(() => new Map(points.map(point => [`${point.date}|${point.service}`, point.p95])), [points]);
  const serviceKey = services.join('|');
  const [domain, setDomain] = useState<[number, number] | null>(null);
  const [expanded, setExpanded] = useState(false);
  const start = Math.min(domain?.[0] ?? 0, Math.max(0, dates.length - 1));
  const end = Math.max(start, Math.min(domain?.[1] ?? Math.max(0, dates.length - 1), Math.max(0, dates.length - 1)));
  const count = Math.max(1, end - start + 1);
  const visibleDates = dates.slice(start, end + 1);

  const series = useMemo(() => serviceKey ? serviceKey.split('|').map((service, index) => ({
    id: service,
    label: niceService(service),
    color: colors[index % colors.length],
    yAxisId: services.length > 1 ? 'shared-latency' : service,
    data: visibleDates.map(date => readings.get(`${date}|${service}`) ?? null),
    connectNulls: false,
    showMark: true,
    shape: 'circle' as const,
    curve: 'linear' as const,
    valueFormatter: (value: number | null) => value == null ? 'No observation' : `${value} ms`,
  })) : [], [serviceKey, visibleDates, readings]);

  const yAxis = services.length > 1
    ? [{ id: 'shared-latency', scaleType: 'log' as const, min: 1, position: 'left' as const, width: 58, label: 'p95 latency (ms, log scale)' }]
    : [{ id: services[0] ?? 'latency', scaleType: 'linear' as const, min: 0, position: 'left' as const, width: 58, label: 'p95 latency (ms)' }];

  const resetZoom = () => setDomain(null);
  const zoom = (factor: number) => {
    if (dates.length < 2) return;
    const nextCount = Math.min(dates.length, Math.max(3, Math.round(count * factor)));
    const center = (start + end) / 2;
    let nextStart = Math.max(0, Math.round(center - (nextCount - 1) / 2));
    let nextEnd = Math.min(dates.length - 1, nextStart + nextCount - 1);
    nextStart = Math.max(0, nextEnd - nextCount + 1);
    setDomain(nextCount === dates.length ? null : [nextStart, nextEnd]);
  };

  useEffect(() => { setDomain(null); }, [points, serviceKey]);
  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setExpanded(false); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', onKeyDown); };
  }, [expanded]);

  const measuredCount = series.reduce((total, item) => total + item.data.filter(value => value !== null).length, 0);
  const closeOnBackdrop = (event: MouseEvent<HTMLDivElement>) => { if (event.target === event.currentTarget) setExpanded(false); };

  return <div className={expanded ? 'chartModalBackdrop' : 'chartSectionWrap'} onMouseDown={expanded ? closeOnBackdrop : undefined}>
    <section className={`chartcard muiChartCard${expanded ? ' chartcard--modal' : ''}`} role={expanded ? 'dialog' : undefined} aria-modal={expanded || undefined} aria-label={expanded ? 'Expanded latency chart' : undefined}>
      <div className="chartheader">
        <div><h3>Latency over time</h3><p>{services.length > 1 ? 'All services share one logarithmic millisecond axis so low and high values stay visible.' : 'Daily p95 latency in milliseconds; gaps mean no observation.'}</p></div>
        <div className="charttools" aria-label="Chart zoom controls">
          <span className="zoomrange">{dates[start] ?? '--'} to {dates[end] ?? '--'}</span>
          <Button aria-label="Zoom in" title="Zoom in" disabled={count <= 3} onClick={() => zoom(.7)}><Plus size={14}/></Button>
          <Button aria-label="Zoom out" title="Zoom out" disabled={!domain} onClick={() => zoom(1.5)}><Minus size={14}/></Button>
          {!expanded && <Button aria-label="Expand chart" title="Expand chart" onClick={() => setExpanded(true)}><Expand size={14}/></Button>}
          {expanded && <><Button aria-label="Reset zoom" title="Reset zoom" disabled={!domain} onClick={resetZoom}><RotateCcw size={14}/></Button><Button aria-label="Close expanded chart" title="Close" onClick={() => setExpanded(false)}><X size={15}/></Button></>}
        </div>
      </div>
      <div className="muiChartPlot">
        {services.length === 0 || visibleDates.length === 0 ? <div className="muiChartEmpty">No p95 observations for this selection.</div> : <LineChart
          key={services.join('|')}
          xAxis={[{ scaleType: 'point', data: visibleDates, valueFormatter: (date: string) => formatDate(date), tickLabelStyle: { fontSize: 10 } }]}
          yAxis={yAxis}
          series={series}
          height={expanded ? 540 : 380}
          axisHighlight={{ x: 'line' }}
          slotProps={{
            tooltip: { trigger: 'axis', anchor: 'pointer', sort: 'none' },
            legend: { position: { vertical: 'bottom', horizontal: 'center' }, direction: 'horizontal', toggleVisibilityOnClick: true },
          }}
          sx={{
            '& .MuiChartsAxis-line': { stroke: '#e5eaf1' },
            '& .MuiChartsAxis-tick': { stroke: '#e5eaf1' },
            '& .MuiChartsAxis-tickLabel': { fill: '#8290a5', fontFamily: 'DM Sans, sans-serif' },
            '& .MuiChartsLegend-root': { gap: '4px' },
            '& .MuiChartsLegend-series text': { fill: '#68768e', fontFamily: 'DM Sans, sans-serif', fontSize: '11px' },
            '& .MuiChartsTooltip-root': { zIndex: 10 },
            '& .MuiChartsTooltip-paper': { minWidth: 190, padding: '10px 13px', border: '1px solid #e3e8f0', borderRadius: '10px', backgroundColor: '#fff', boxShadow: '0 12px 32px #26344d26' },
            '& .MuiChartsTooltip-table': { width: '100%', borderCollapse: 'separate', borderSpacing: '0 5px' },
            '& .MuiChartsTooltip-table caption': { padding: '0 0 8px', borderBottom: '1px solid #edf0f5', color: '#344158', fontFamily: 'DM Sans, sans-serif', fontSize: '12px', fontWeight: 700, textAlign: 'left' },
            '& .MuiChartsTooltip-row': { color: '#5f6f87', fontFamily: 'DM Sans, sans-serif', fontSize: '11px' },
            '& .MuiChartsTooltip-labelCell': { padding: '2px 16px 2px 0' },
            '& .MuiChartsTooltip-valueCell': { padding: '2px 0', color: '#29364c', fontWeight: 700, textAlign: 'right', whiteSpace: 'nowrap' },
            '& .MuiChartsTooltip-mark': { width: 8, height: 8, borderRadius: '50%' },
            '& .MuiMarkElement-root': { r: '3px', stroke: '#fff', strokeWidth: 1.2 },
          }}
        />}
      </div>
      <div className="chartfoot"><span>{measuredCount} measured p95 values in view</span><span>{services.length > 1 ? 'Log scale preserves visibility across services; hover values remain exact milliseconds.' : 'Daily p95 is an observed percentile, not a combined system percentile.'}</span></div>
    </section>
  </div>;
}
