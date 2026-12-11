export function Alert({ type = 'info', message }: { type?: 'info' | 'success' | 'error' | 'warning'; message: string }) {
  const styles = {
    info: 'bg-blue-50 text-blue-800 border-blue-200',
    success: 'bg-green-50 text-green-800 border-green-200',
    error: 'bg-red-50 text-red-800 border-red-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
  } as const;
  return <div className={`rounded-lg border px-4 py-3 text-sm ${styles[type]}`}>{message}</div>;
}

export function StatCard({ label, value, icon, sub }: { label: string; value: string | number; icon?: React.ReactNode; sub?: string }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold text-navy-900">{value}</p>
          {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
        </div>
        {icon && <div className="rounded-xl bg-bemsa-greenLight p-3 text-bemsa-green">{icon}</div>}
      </div>
    </div>
  );
}
