import { ChevronDown, Server } from 'lucide-react';
interface Props { value: string; services: string[]; onChange: (service: string) => void }
const label = (service: string) => service.split('-').map(part => part.toUpperCase() === 'API' ? 'API' : part[0].toUpperCase() + part.slice(1)).join(' ');
export function ServiceFilter({ value, services, onChange }: Props) {
  return <label className="serviceFilter">
    <span className="serviceFilterIcon"><Server size={15}/></span>
    <span className="serviceFilterText"><small>SERVICE SCOPE</small><select aria-label="Service scope" value={value} onChange={event => onChange(event.target.value)}>
      <option value="all">All services ({services.length})</option>
      {services.map(service => <option key={service} value={service}>{label(service)}</option>)}
    </select></span>
    <ChevronDown className="serviceFilterChevron" size={15}/>
  </label>;
}
