'use client';

import { useFormStatus } from 'react-dom';
import { cn } from '@/lib/utils';

export function Button({
  children,
  className,
  variant = 'primary',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'navy' | 'outline' | 'danger' }) {
  const { pending } = useFormStatus();
  const styles = {
    primary: 'btn-primary',
    navy: 'btn-navy',
    outline: 'btn-outline',
    danger: 'btn-danger',
  } as const;
  return (
    <button className={cn(styles[variant], className)} disabled={pending || props.disabled} {...props}>
      {pending ? <span className="inline-flex items-center gap-2"><span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />Please wait...</span> : children}
    </button>
  );
}
