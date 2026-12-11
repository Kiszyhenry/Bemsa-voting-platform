'use client';

import { useFormStatus } from 'react-dom';
import { cn } from '@/lib/utils';

export function DeleteButton({ label = 'Delete', className, confirmMessage = 'Are you sure? This action cannot be undone.' }: { label?: string; className?: string; confirmMessage?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn('text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-60', className)}
      onClick={(e) => {
        if (!confirm(confirmMessage)) e.preventDefault();
      }}
    >
      {pending ? 'Working...' : label}
    </button>
  );
}
