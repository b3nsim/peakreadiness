import type { TrainingStatusResult } from '@/types';
import { Activity } from 'lucide-react';

interface StatusCardProps { status: TrainingStatusResult; }

export function StatusCard({ status }: StatusCardProps) {
  const bgColour = status.statusColour;
  const isLime = bgColour === '#D9FF00';
  const textColour = isLime ? '#0B1E17' : '#FFFFFF';

  return (
    <div className="rounded-3xl p-6 relative overflow-hidden" style={{ backgroundColor: bgColour }}>
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold uppercase tracking-[0.15em] opacity-70" style={{ color: textColour }}>Status</span>
          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ backgroundColor: `${textColour}25`, color: textColour }}>{status.confidenceScore}% confidence</span>
        </div>
        <div className="flex items-center gap-3 mb-3">
          <Activity size={22} style={{ color: textColour }} />
          <h2 className="text-2xl font-bold" style={{ color: textColour }}>{status.statusLabel}</h2>
        </div>
        <div className="flex items-center gap-4 mb-4">
          <ScorePill label="Recovery" value={status.recoveryReadinessScore} max={100} textColour={textColour} />
          <ScorePill label="Load" value={status.trainingLoadScore} max={100} textColour={textColour} />
          <ScorePill label="Ratio" value={Math.round(status.weeklyLoadRatio * 100)} max={150} textColour={textColour} />
        </div>
        <div className="rounded-2xl p-3.5 mb-3" style={{ backgroundColor: `${textColour}12` }}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.15em] mb-1 opacity-60" style={{ color: textColour }}>Coach Note</p>
          <p className="text-sm leading-relaxed" style={{ color: textColour }}>{status.shortCoachNote}</p>
        </div>
        <div className="rounded-2xl p-3.5" style={{ backgroundColor: `${textColour}18` }}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.15em] mb-1 opacity-60" style={{ color: textColour }}>Next Best Action</p>
          <p className="text-sm font-medium leading-relaxed" style={{ color: textColour }}>{status.nextBestAction}</p>
        </div>
      </div>
      <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full opacity-10" style={{ background: `radial-gradient(circle, ${textColour}, transparent)` }} />
    </div>
  );
}

function ScorePill({ label, value, max, textColour }: { label: string; value: number; max: number; textColour: string }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="flex-1">
      <div className="flex items-baseline gap-1 mb-1">
        <span className="text-lg font-bold" style={{ color: textColour }}>{value}</span>
        <span className="text-[10px] opacity-50" style={{ color: textColour }}>{label}</span>
      </div>
      <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: `${textColour}20` }}>
        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: textColour }} />
      </div>
    </div>
  );
}
