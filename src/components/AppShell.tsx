import type { ReactNode } from 'react';
import { BottomNav } from './BottomNav';

interface AppShellProps { children: ReactNode; }

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-[#F4F6F3]">
      <main className="pt-4 pb-28 px-5 max-w-lg mx-auto">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
