'use client';

import { useFormStatus } from 'react-dom';
import { cn } from '@/lib/utils';

export function SubmitButton({
  children,
  className,
  variant = 'primary',
  pendingText = 'Please wait...',
}: {
  children: React.ReactNode;
  className?: string;
  variant?: 'primary' | 'navy' | 'outline' | 'danger';
  pendingText?: string;
}) {
  const { pending } = useFormStatus();
  const styles = {
    primary: 'btn-primary',
    navy: 'btn-navy',
    outline: 'btn-outline',
    danger: 'btn-danger',
  } as const;
  return (
    <button type="submit" className={cn(styles[variant], className)} disabled={pending}>
      {pending ? (
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          {pendingText}
        </span>
      ) : (
        children
      )}
    </button>
  );
}
