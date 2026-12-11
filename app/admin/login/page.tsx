import Link from 'next/link';
import { Brand } from '@/components/ui/Brand';
import { LoginForm } from '@/components/admin/LoginForm';
import { Shield } from 'lucide-react';

export const metadata = { title: 'Admin Login' };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  return (
    <div className="min-h-screen bg-navy-900">
      <div className="container-page flex min-h-screen items-center justify-center py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center">
            <Brand light />
          </div>
          <div className="card p-8">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-bemsa-greenLight text-bemsa-green">
                <Shield className="h-6 w-6" />
              </div>
              <h1 className="text-2xl font-bold text-navy-900">Administrator sign in</h1>
              <p className="mt-2 text-sm text-slate-600">Access the BEMSA election management dashboard.</p>
            </div>
            <LoginForm nextPath={sp.next} />
            <p className="mt-6 text-center text-xs text-slate-500">
              Authorized administrators only. Actions are logged for accountability.
            </p>
          </div>
          <p className="mt-6 text-center text-sm">
            <Link href="/" className="text-slate-300 hover:text-white">&larr; Back to public site</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
