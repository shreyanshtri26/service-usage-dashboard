import { Activity, ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
export function SectionTitle({icon,title,detail,right}:{icon:ReactNode;title:string;detail?:string;right?:ReactNode}){return <div className="sectiontitle"><div><span className="sectionicon">{icon}</span><h2>{title}</h2>{detail&&<span className="count">{detail}</span>}</div>{right&&<span className="sectionnote">{right}</span>}</div>}
