import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';
type Props=PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement>&{variant?:'primary'|'quiet'|'outline'}>;
export function Button({variant='quiet',className='',children,...props}:Props){return <button className={`button button--${variant} ${className}`.trim()} {...props}>{children}</button>;}
