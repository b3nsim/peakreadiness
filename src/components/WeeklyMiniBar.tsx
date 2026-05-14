'use client';

import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell } from 'recharts';
import type { DailyTrainingData } from '@/types';

export function WeeklyMiniBar({ data }: { data: DailyTrainingData[] }) {
  const chartData = data.map(d => ({
    label: new Date(d.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'narrow' }),
    strain: d.dailyStrain,
  }));

  return (
    <ResponsiveContainer width="100%" height={80}>
      <BarChart data={chartData} barCategoryGap="20%">
        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#9CA3AF' }} />
        <YAxis hide />
        <Bar dataKey="strain" radius={[4, 4, 4, 4]} maxBarSize={20}>
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={getStrainColour(entry.strain)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function getStrainColour(strain: number): string {
  if (strain < 8) return '#22C55E';
  if (strain < 12) return '#D9FF00';
  if (strain < 16) return '#F59E0B';
  if (strain < 19) return '#F97316';
  return '#EF4444';
}
