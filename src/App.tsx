import { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import DashboardPage from '@/pages/Dashboard';
import TodayPage from '@/pages/Today';
import WeekPage from '@/pages/Week';
import TrendsPage from '@/pages/Trends';
import SettingsPage from '@/pages/Settings';
import SessionDetailPage from '@/pages/SessionDetail';
import { handleCallback, restoreSession } from '@/lib/whoop';

function App() {
  // Handle WHOOP OAuth callback on mount
  useEffect(() => {
    // Check if we just returned from WHOOP authorization
    handleCallback().then(ok => {
      if (ok) {
        // Successfully authenticated — the page already redirected.
        // Reload to clean state and trigger a data sync.
        window.location.reload();
      }
    });

    // Try to restore an existing session from localStorage
    restoreSession();
  }, []);

  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/today" element={<TodayPage />} />
      <Route path="/week" element={<WeekPage />} />
      <Route path="/trends" element={<TrendsPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/sessions/:id" element={<SessionDetailPage />} />
    </Routes>
  );
}

export default App;
