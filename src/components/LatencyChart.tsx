import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { ChartsDataProvider } from '@mui/x-charts/ChartsDataProvider';
import { ChartsSurface } from '@mui/x-charts/ChartsSurface';
import { LinePlot } from '@mui/x-charts/LineChart';
import { ChartsXAxis } from '@mui/x-charts/ChartsXAxis';
import { ChartsYAxis } from '@mui/x-charts/ChartsYAxis';
import { ChartsAxisHighlight } from '@mui/x-charts/ChartsAxisHighlight';
import { ChartsTooltip } from '@mui/x-charts/ChartsTooltip';
import { ChartsLegend } from '@mui/x-charts/ChartsLegend';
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
    valueFormatter: (value: number | null) => value == null ? 'No value' : `${value} ms`,
  })) : [], [serviceKey, visibleDates, readings]);

  const yAxis = services.length > 1
    ? [{ id: 'shared-latency', scaleType: 'linear' as const, min: 0, max: 1400, position: 'left' as const, width: 68, label: 'p95 latency (ms)', valueFormatter: (value: number) => String(value) }]
    : [{ id: services[0] ?? 'latency', scaleType: 'linear' as const, min: 0, position: 'left' as const, width: 68, label: 'p95 latency (ms)', valueFormatter: (value: number) => String(value) }];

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
        <div><h3>Latency over time</h3><p>{services.length > 1 ? 'All services share one millisecond axis; gaps mean no observation.' : 'Daily p95 latency in milliseconds; gaps mean no observation.'}</p></div>
        <div className="charttools" aria-label="Chart zoom controls">
          <span className="zoomrange">{dates[start] ?? '--'} to {dates[end] ?? '--'}</span>
          <Button aria-label="Zoom in" title="Zoom in" disabled={count <= 3} onClick={() => zoom(.7)}><Plus size={14}/></Button>
          <Button aria-label="Zoom out" title="Zoom out" disabled={!domain} onClick={() => zoom(1.5)}><Minus size={14}/></Button>
          {!expanded && <Button aria-label="Expand chart" title="Expand chart" onClick={() => setExpanded(true)}><Expand size={14}/></Button>}
          {expanded && <><Button aria-label="Reset zoom" title="Reset zoom" disabled={!domain} onClick={resetZoom}><RotateCcw size={14}/></Button><Button aria-label="Close expanded chart" title="Close" onClick={() => setExpanded(false)}><X size={15}/></Button></>}
        </div>
      </div>
      <div className="muiChartPlot">
        {services.length === 0 || visibleDates.length === 0 ? <div className="muiChartEmpty">No p95 observations for this selection.</div> : <ChartsDataProvider
          key={services.join('|')}
          xAxis={[{ id: 'dates', scaleType: 'point', data: visibleDates, valueFormatter: (date: string) => formatDate(date), tickLabelStyle: { fontSize: 10 } }]}
          yAxis={yAxis}
          series={series.map(item => ({ ...item, type: 'line' as const }))}
          height={expanded ? 540 : 350}
          margin={{ top: 10, right: 136, bottom: 34, left: 84 }}
          >
          <ChartsSurface sx={{
            '& .MuiChartsAxis-line': { stroke: '#e5eaf1' },
            '& .MuiChartsAxis-tick': { stroke: '#e5eaf1' },
            '& .MuiChartsAxis-tickLabel': { fill: '#8290a5', fontFamily: 'DM Sans, sans-serif' },
            '& .MuiMarkElement-root': { r: '3px', stroke: '#fff', strokeWidth: 1.2 },
          }}>
            <LinePlot />
            <ChartsAxisHighlight x="line" />
            <ChartsXAxis axisId="dates" />
            {yAxis.map(axis => <ChartsYAxis key={axis.id} axisId={axis.id} />)}
          </ChartsSurface>
          <ChartsTooltip className="latencyTooltip" trigger="axis" anchor="pointer" sort="none" />
          <ChartsLegend className="latencyLegend" direction="horizontal" toggleVisibilityOnClick />
        </ChartsDataProvider>}
      </div>
      <div className="chartfoot"><span>{measuredCount} measured p95 values in view</span><span>{services.length > 1 ? "Each line shows its service's observed daily p95; hover for exact values." : 'Daily p95 is an observed percentile, not a combined system percentile.'}</span></div>
    </section>
  </div>;
}
