'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  LayoutDashboard,
  CalendarCheck2,
  Users,
  KeyRound,
  BarChart3,
  ScrollText,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { Brand } from '@/components/ui/Brand';
import { cn } from '@/lib/utils';
import type { Profile } from '@/types/db';
import { logoutAction } from '@/app/actions/auth';

const nav = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/elections', label: 'Elections', icon: CalendarCheck2 },
  { href: '/admin/candidates', label: 'Candidates', icon: Users },
  { href: '/admin/codes', label: 'Invitation Codes', icon: KeyRound },
  { href: '/admin/results', label: 'Results', icon: BarChart3 },
  { href: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
];

export function AdminShell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f4f7fb]">
      <div className="lg:hidden sticky top-0 z-40 flex items-center justify-between border-b bg-navy-900 px-4 py-3 text-white">
        <Brand light size={36} />
        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg border border-white/20 p-2"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <div className="flex">
        <aside
          className={cn(
            'fixed inset-y-0 left-0 z-50 w-72 transform border-r border-navy-800 bg-navy-900 text-white transition-transform lg:static lg:translate-x-0',
            open ? 'translate-x-0' : '-translate-x-full'
          )}
        >
          <div className="flex h-full flex-col">
            <div className="border-b border-white/10 px-5 py-5">
              <Brand light />
              <div className="mt-4 rounded-xl bg-white/5 px-3 py-2">
                <p className="text-xs text-slate-300">Signed in as</p>
                <p className="truncate text-sm font-semibold text-white">{profile.full_name || 'Administrator'}</p>
                <p className="text-xs capitalize text-emerald-300">{profile.role.replace('_', ' ')}</p>
              </div>
            </div>

            <nav className="flex-1 space-y-1 px-3 py-4">
              {nav.map((item) => {
                const active = pathname === item.href || (item.href !== '/admin/dashboard' && pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      active ? 'bg-bemsa-green text-white' : 'text-slate-200 hover:bg-white/10 hover:text-white'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="space-y-1 border-t border-white/10 px-3 py-4">
              <Link
                href="/results"
                target="_blank"
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white"
              >
                <ExternalLink className="h-4 w-4" />
                Public Results
              </Link>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </aside>

        {open && <button className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu" />}

        <div className="min-w-0 flex-1">
          <main className="p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
