import Link from 'next/link';
import { Brand } from '@/components/ui/Brand';

export function PublicHeader() {
  return (
    <header className="border-b border-navy-900/10 bg-navy-900 text-white">
      <div className="container-page flex items-center justify-between py-4">
        <Brand light />
        <nav className="flex items-center gap-2 sm:gap-4">
          <Link href="/results" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white">
            Live Progress
          </Link>
          <Link href="/admin/login" className="rounded-lg border border-white/20 px-3 py-2 text-sm font-medium text-white hover:bg-white/10">
            Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="container-page flex flex-col items-center justify-between gap-4 py-8 sm:flex-row">
        <div className="flex items-center gap-3">
          <div className="text-sm">
            <div className="font-semibold text-navy-900">Benue Medical &amp; Dental Students Association</div>
            <div className="text-xs text-slate-500">Official electronic voting platform</div>
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm text-slate-500">
          <Link href="/results" className="hover:text-navy-900">Results</Link>
          <Link href="/admin/login" className="hover:text-navy-900">Administrator</Link>
        </div>
      </div>
    </footer>
  );
}
