import type { ReactNode } from 'react';

interface MetricCardProps { icon: ReactNode; label: string; value: string; sub?: string; colour?: string; }

export function MetricCard({ icon, label, value, sub, colour = '#0B1E17' }: MetricCardProps) {
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${colour}15`, color: colour }}>{icon}</div>
      <div className="min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-0.5">{label}</p>
        <div className="flex items-baseline gap-1.5">
          <span className="text-lg font-bold text-[#0B1E17]">{value}</span>
          {sub && <span className="text-[11px] text-gray-400">{sub}</span>}
        </div>
      </div>
    </div>
  );
}
