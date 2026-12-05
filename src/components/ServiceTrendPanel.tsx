import type { PointerEvent } from 'react';

export interface TrendRow { date: string; [service: string]: string | number | null }
interface Props {
  rows: TrendRow[];
  service: string;
  color: string;
  start: number;
  end: number;
  hoverIndex: number | null;
  onHover: (index: number, x: number, y: number, stageWidth: number, stageHeight: number) => void;
  onLeave: () => void;
}
const W = 400;
const H = 142;
const LEFT = 39;
const RIGHT = 10;
const TOP = 10;
const BOTTOM = 21;
const plotW = W - LEFT - RIGHT;
const plotH = H - TOP - BOTTOM;
const scaleLimit = (values: number[]) => {
  const max = Math.max(0, ...values);
  if (!max) return 10;
  const raw = max * 1.12;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find(value => value * magnitude >= raw) ?? 10;
  return step * magnitude;
};
export function ServiceTrendPanel({ rows, service, color, start, end, hoverIndex, onHover, onLeave }: Props) {
  const visible = rows.slice(start, end + 1);
  const values = visible.map(row => typeof row[service] === 'number' ? row[service] as number : null);
  const scaleMax = scaleLimit(values.filter((value): value is number => value !== null));
  const latest = [...values].reverse().find((value): value is number => value !== null);
  const dateX = (index: number) => LEFT + (visible.length <= 1 ? plotW / 2 : index / (visible.length - 1) * plotW);
  const valueY = (value: number) => TOP + (1 - value / scaleMax) * plotH;
  const paths: string[] = [];
  let path = '';
  values.forEach((value, index) => {
    if (value === null) {
      if (path) paths.push(path);
      path = '';
      return;
    }
    path += `${path ? ' L' : 'M'} ${dateX(index).toFixed(1)} ${valueY(value).toFixed(1)}`;
  });
  if (path) paths.push(path);
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const svgX = (event.clientX - rect.left) / rect.width * W;
    const fraction = Math.min(1, Math.max(0, (svgX - LEFT) / plotW));
    const index = start + (visible.length <= 1 ? 0 : Math.round(fraction * (visible.length - 1)));
    const dimensions = event.currentTarget.closest('.trendStage')?.getBoundingClientRect();
    onHover(index, dimensions ? event.clientX - dimensions.left : 0, dimensions ? event.clientY - dimensions.top : 0, dimensions?.width ?? rect.width, dimensions?.height ?? rect.height);
  };
  const activeLocal = hoverIndex !== null && hoverIndex >= start && hoverIndex <= end ? hoverIndex - start : null;
  return <article className="trendPanel">
    <div className="trendPanelHead"><span><i style={{ background: color }}/>{service.replace('-api','').replace('-',' ')}</span><b>{latest === undefined ? 'N/A' : `${latest} ms`}</b></div>
    <svg className="trendSvg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${service} daily p95 latency trend`} onPointerMove={onPointerMove} onPointerLeave={onLeave}>
      {[0, .5, 1].map(fraction => {
        const y = TOP + fraction * plotH;
        const tick = Math.round(scaleMax * (1 - fraction));
        return <g key={fraction}><line x1={LEFT} x2={W-RIGHT} y1={y} y2={y} className="trendGridLine"/><text x={LEFT-6} y={y+3} textAnchor="end" className="trendAxisText">{tick >= 1000 ? `${(tick/1000).toFixed(tick%1000===0?0:1)}k` : tick}</text></g>;
      })}
      {activeLocal !== null && <line x1={dateX(activeLocal)} x2={dateX(activeLocal)} y1={TOP} y2={TOP+plotH} className="trendCrosshair"/>}
      {paths.map((value, index) => <path key={index} d={value} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="trendLine"/>)}
      {values.map((value, index) => value === null ? null : <circle key={`${rows[start+index]?.date}-${service}`} cx={dateX(index)} cy={valueY(value)} r={activeLocal===index?4:2.4} fill={activeLocal===index?color:'#fff'} stroke={color} strokeWidth="1.5" className="trendPoint"/>)}
    </svg>
  </article>;
}
