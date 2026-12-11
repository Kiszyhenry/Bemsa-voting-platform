import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export function Brand({
  className,
  light = false,
  size = 44,
  showText = true,
}: {
  className?: string;
  light?: boolean;
  size?: number;
  showText?: boolean;
}) {
  return (
    <Link href="/" className={cn('flex items-center gap-3', className)}>
      <Image
        src="/bemsa-logo.jpeg"
        alt="BEMSA official logo"
        width={size}
        height={size}
        className="rounded-full object-cover bg-white ring-2 ring-emerald-400/30"
        priority
      />
      {showText && (
        <div className="leading-tight">
          <div className={cn('text-xs font-semibold tracking-[0.16em]', light ? 'text-emerald-300' : 'text-bemsa-green')}>
            BEMSA
          </div>
          <div className={cn('text-sm font-bold sm:text-base', light ? 'text-white' : 'text-navy-900')}>
            Electronic Voting Platform
          </div>
        </div>
      )}
    </Link>
  );
}
