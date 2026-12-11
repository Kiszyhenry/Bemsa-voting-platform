import Link from 'next/link';
import { ShieldCheck, BarChart3, KeyRound, ArrowRight, Vote, Lock, Users } from 'lucide-react';
import { CodeEntryForm } from '@/components/voter/CodeEntryForm';
import { PublicFooter, PublicHeader } from '@/components/ui/PublicShell';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#f6f9fc]">
      <PublicHeader />

      <main>
        <section className="relative overflow-hidden bg-navy-900 text-white">
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, #1F8F5F 0, transparent 35%), radial-gradient(circle at 80% 30%, #C9A84C 0, transparent 25%)' }} />
          <div className="container-page relative grid gap-10 py-14 lg:grid-cols-2 lg:items-center lg:py-20">
            <div>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                Secure • Transparent • Official
              </p>
              <h1 className="max-w-xl text-4xl font-extrabold leading-tight text-white sm:text-5xl">
                Benue Medical &amp; Dental Students Association
                <span className="block text-emerald-300">Elections</span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-200">
                Cast your vote securely using your unique invitation code. Every valid code counts as one ballot,
                and results are recorded through a protected server-side voting system.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#vote" className="btn-primary">
                  Vote now <ArrowRight className="h-4 w-4" />
                </a>
                <Link href="/results" className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10">
                  <BarChart3 className="h-4 w-4" /> View live progress
                </Link>
              </div>
              <div className="mt-10 grid grid-cols-1 gap-4 max-w-lg sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <Lock className="mb-2 h-5 w-5 text-emerald-300" />
                  <div className="text-xs text-slate-300">Secure server-side voting</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <KeyRound className="mb-2 h-5 w-5 text-emerald-300" />
                  <div className="text-xs text-slate-300">Single-use invitation codes</div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3">
                  <Users className="mb-2 h-5 w-5 text-emerald-300" />
                  <div className="text-xs text-slate-300">Public aggregate progress</div>
                </div>
              </div>
            </div>

            <div id="vote" className="card p-6 sm:p-8 text-slate-900">
              <div className="mb-6 flex items-start gap-3">
                <div className="rounded-xl bg-bemsa-greenLight p-3 text-bemsa-green">
                  <Vote className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-navy-900">Enter your invitation code</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Use the unique code issued by the election administrator. Each code can submit one ballot.
                  </p>
                </div>
              </div>
              <CodeEntryForm />
              <p className="mt-5 text-xs leading-relaxed text-slate-500">
                By continuing, you confirm you are an eligible BEMSA member using an officially issued code.
                Your ballot selections are recorded separately from invitation codes.
              </p>
            </div>
          </div>
        </section>

        <section className="container-page py-14">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold text-navy-900">How it works</h2>
            <p className="mt-2 text-slate-600">A simple, secure voting process for eligible BEMSA members.</p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { step: '1', title: 'Get your code', desc: 'Election administrators issue a unique, single-use invitation code to each eligible voter.', icon: KeyRound },
              { step: '2', title: 'Cast your ballot', desc: 'Enter your code, review candidates for each position, and confirm your selections.', icon: Vote },
              { step: '3', title: 'Track progress', desc: 'View public aggregate results and participation progress as the election unfolds.', icon: BarChart3 },
            ].map((item) => (
              <div key={item.step} className="card p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white">{item.step}</span>
                  <item.icon className="h-5 w-5 text-bemsa-green" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-navy-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
          <p className="mx-auto mt-10 max-w-3xl text-center text-xs leading-relaxed text-slate-500">
            Privacy note: ballot selections are stored separately from invitation codes and results are shown only in aggregate.
            In small elections, timing or small group sizes may still allow inference; this platform does not claim guaranteed anonymity.
          </p>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
