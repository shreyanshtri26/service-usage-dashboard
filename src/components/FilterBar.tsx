import { Filter, Search } from 'lucide-react';
import { Button } from './Button';
import { ServiceFilter } from './ServiceFilter';
interface Props {
  services: string[]; service: string; from: string; to: string; minDate: string; maxDate: string; query: string;
  onServiceChange: (value: string) => void; onFromChange: (value: string) => void; onToChange: (value: string) => void;
  onQueryChange: (value: string) => void; onClear: () => void;
}
function DateFilter({ label, value, min, max, onChange }: { label: string; value: string; min: string; max: string; onChange: (value: string) => void }) {
  return <label className="datefield"><span>{label}</span><input aria-label={label} type="date" min={min} max={max} value={value} onChange={event => onChange(event.target.value)}/></label>;
}
function UsageSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <label className="search"><Search size={15}/><input aria-label="Search service or region" placeholder="Search service or region" value={value} onChange={event => onChange(event.target.value)}/></label>;
}
export function FilterBar({ services, service, from, to, minDate, maxDate, query, onServiceChange, onFromChange, onToChange, onQueryChange, onClear }: Props) {
  return <section className="filters"><div className="filterlabel"><Filter size={15}/> FILTERS</div>
    <ServiceFilter value={service} services={services} onChange={onServiceChange}/>
    <DateFilter label="From" value={from} min={minDate} max={to||maxDate} onChange={onFromChange}/>
    <DateFilter label="To" value={to} min={from||minDate} max={maxDate} onChange={onToChange}/>
    <UsageSearch value={query} onChange={onQueryChange}/><Button onClick={onClear}>Clear</Button>
  </section>;
}
