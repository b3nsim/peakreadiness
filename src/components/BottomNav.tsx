import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, CalendarDays, BarChart3, TrendingUp, Settings } from 'lucide-react';

const NAV = [
  { href: '/', label: 'Home', icon: LayoutDashboard },
  { href: '/today', label: 'Today', icon: CalendarDays },
  { href: '/week', label: 'Week', icon: BarChart3 },
  { href: '/trends', label: 'Trends', icon: TrendingUp },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function BottomNav() {
  const location = useLocation();
  const pathname = location.pathname;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-md border-t border-gray-100">
      <div className="max-w-lg mx-auto flex items-center justify-around px-2 py-1">
        {NAV.map(item => {
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link key={item.label} to={item.href}
              className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-colors ${isActive ? 'text-[#0B1E17]' : 'text-gray-300'}`}>
              <Icon size={20} strokeWidth={isActive ? 2.5 : 1.5} />
              <span className="text-[9px] font-medium">{item.label}</span>
              {isActive && <span className="w-4 h-0.5 rounded-full bg-[#0B1E17]" />}
            </Link>
          );
        })}
      </div>
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  );
}
