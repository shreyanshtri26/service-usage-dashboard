import { Search } from 'lucide-react';
import type { ReactNode } from 'react';
export function EmptyState({title,description,action}:{title:string;description:string;action:ReactNode}){return <section className="empty"><div className="emptyicon"><Search size={22}/></div><h2>{title}</h2><p>{description}</p>{action}</section>}
