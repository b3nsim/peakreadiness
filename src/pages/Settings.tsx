import { useState, useEffect, useCallback } from 'react';
import { AppShell } from '@/components/AppShell';
import { DEFAULT_PROFILE, clearData } from '@/lib/data';
import { loadSettings, saveSettings } from '@/lib/settings';
import {
  isWhoopConfigured,
  isAuthenticated,
  initiateAuth,
  logout,
} from '@/lib/whoop';
import type { AppSettings, SportFocus, WeeklyGoal, MainObjective, BaselinePeriod, RiskSensitivity } from '@/types';
import { DEFAULT_SETTINGS } from '@/types';
import {
  User, Zap, Target, BarChart3, Shield, Watch,
  RotateCcw, ChevronRight, Check, Smartphone,
  Activity, TrendingUp, Heart, Link2, Unlink,
} from 'lucide-react';

const SPORT_OPTIONS: { value: SportFocus; label: string; icon: React.ReactNode }[] = [
  { value: 'Triathlon', label: 'Triathlon', icon: <Activity size={14} /> },
  { value: 'Running', label: 'Running', icon: <Zap size={14} /> },
  { value: 'Cycling', label: 'Cycling', icon: <Target size={14} /> },
  { value: 'Hybrid', label: 'Hybrid', icon: <TrendingUp size={14} /> },
  { value: 'General', label: 'General', icon: <Heart size={14} /> },
];

const GOAL_OPTIONS: { value: WeeklyGoal; label: string; sub: string }[] = [
  { value: 'Low', label: 'Low', sub: '3-4 sessions / week' },
  { value: 'Moderate', label: 'Moderate', sub: '5-7 sessions / week' },
  { value: 'High', label: 'High', sub: '8-12 sessions / week' },
];

const OBJECTIVE_OPTIONS: { value: MainObjective; label: string; sub: string }[] = [
  { value: 'Build fitness', label: 'Build Fitness', sub: 'Progressive overload' },
  { value: 'Maintain', label: 'Maintain', sub: 'Hold current level' },
  { value: 'Race prep', label: 'Race Prep', sub: 'Sharpen for race day' },
  { value: 'Recovery', label: 'Recovery', sub: 'Rest and rebuild' },
  { value: 'Hybrid performance', label: 'Hybrid Performance', sub: 'Multi-sport focus' },
];

const BASELINE_OPTIONS: { value: BaselinePeriod; label: string; sub: string }[] = [
  { value: 30, label: '30 days', sub: 'Shorter, more responsive' },
  { value: 42, label: '42 days', sub: 'Balanced' },
  { value: 60, label: '60 days', sub: 'Longer, more stable' },
];

const RISK_OPTIONS: { value: RiskSensitivity; label: string; sub: string; colour: string }[] = [
  { value: 'Conservative', label: 'Conservative', sub: 'Earlier warnings', colour: '#22C55E' },
  { value: 'Balanced', label: 'Balanced', sub: 'Standard thresholds', colour: '#F59E0B' },
  { value: 'Aggressive', label: 'Aggressive', sub: 'Higher tolerance', colour: '#EF4444' },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [activeSheet, setActiveSheet] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setSettings(loadSettings());
    setMounted(true);
  }, []);

  const updateSetting = useCallback(<K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings(prev => {
      const next = { ...prev, [key]: value };
      saveSettings(next);
      return next;
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 1500);
  }, []);

  const handleReset = () => {
    if (confirm('Reset all data and regenerate mock data?')) {
      clearData();
      localStorage.removeItem('pr:settings');
      window.location.reload();
    }
  };

  if (!mounted) return <Loading />;

  return (
    <AppShell>
      <header className="mb-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-400">PeakReadiness</p>
        <h1 className="text-2xl font-bold text-[#0B1E17]">Settings</h1>
      </header>

      {/* ===== ATHLETE PROFILE ===== */}
      <section className="mb-6">
        <SectionLabel>Athlete Profile</SectionLabel>
        <div className="space-y-3">
          {/* Profile card */}
          <div className="bg-white rounded-3xl p-5 shadow-sm">
            <div className="flex items-center gap-4 mb-4 pb-4 border-b border-gray-100">
              <div className="w-14 h-14 rounded-2xl bg-[#0B1E17] flex items-center justify-center flex-shrink-0">
                <User size={24} className="text-[#D9FF00]" />
              </div>
              <div>
                <p className="text-lg font-bold text-[#0B1E17]">{DEFAULT_PROFILE.name}</p>
                <p className="text-xs text-gray-400">{settings.sportFocus} &middot; {settings.weeklyGoal} volume</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <ProfileRow icon={<User size={14} />} label="Age" value={`${DEFAULT_PROFILE.age}`} />
              <ProfileRow icon={<Zap size={14} />} label="Weight" value={`${DEFAULT_PROFILE.weightKg} kg`} />
              <ProfileRow icon={<Heart size={14} />} label="Max HR" value={`${DEFAULT_PROFILE.maxHeartRate} bpm`} />
              <ProfileRow icon={<Activity size={14} />} label="Rest HR" value={`${DEFAULT_PROFILE.restingHeartRateBaseline} bpm`} />
            </div>
          </div>

          {/* Sport Focus */}
          <SelectionCard
            icon={<Target size={16} />}
            label="Sport Focus"
            value={settings.sportFocus}
            onClick={() => setActiveSheet('sport')}
          />

          {/* Weekly Training Goal */}
          <SelectionCard
            icon={<BarChart3 size={16} />}
            label="Weekly Training Goal"
            value={settings.weeklyGoal}
            sub={GOAL_OPTIONS.find(g => g.value === settings.weeklyGoal)?.sub}
            onClick={() => setActiveSheet('goal')}
          />

          {/* Main Objective */}
          <SelectionCard
            icon={<TrendingUp size={16} />}
            label="Main Objective"
            value={settings.mainObjective}
            sub={OBJECTIVE_OPTIONS.find(o => o.value === settings.mainObjective)?.sub}
            onClick={() => setActiveSheet('objective')}
          />
        </div>
      </section>

      {/* ===== SCORING SETTINGS ===== */}
      <section className="mb-6">
        <SectionLabel>Scoring Settings</SectionLabel>
        <div className="space-y-3">
          {/* Baseline Period */}
          <SelectionCard
            icon={<BarChart3 size={16} />}
            label="Baseline Period"
            value={`${settings.baselinePeriod} days`}
            sub={BASELINE_OPTIONS.find(b => b.value === settings.baselinePeriod)?.sub}
            onClick={() => setActiveSheet('baseline')}
          />

          {/* Risk Sensitivity */}
          <SelectionCard
            icon={<Shield size={16} />}
            label="Risk Sensitivity"
            value={settings.riskSensitivity}
            sub={RISK_OPTIONS.find(r => r.value === settings.riskSensitivity)?.sub}
            colour={RISK_OPTIONS.find(r => r.value === settings.riskSensitivity)?.colour}
            onClick={() => setActiveSheet('risk')}
          />
        </div>
      </section>

      {/* ===== WHOOP CONNECTION ===== */}
      <WhoopSection />

      {/* ===== DATA ===== */}
      <section className="mb-6">
        <SectionLabel>Data</SectionLabel>
        <button
          onClick={handleReset}
          className="w-full bg-white rounded-3xl p-5 shadow-sm flex items-center gap-4 hover:bg-red-50 transition-colors text-left"
        >
          <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center flex-shrink-0">
            <RotateCcw size={18} className="text-red-500" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-[#0B1E17]">Reset All Data</p>
            <p className="text-xs text-gray-400">Clear settings and regenerate mock data</p>
          </div>
          <ChevronRight size={16} className="text-gray-300" />
        </button>
      </section>

      {/* ===== APP INFO ===== */}
      <section className="mb-6">
        <SectionLabel>About</SectionLabel>
        <div className="bg-white rounded-3xl p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#0B1E17] flex items-center justify-center flex-shrink-0">
              <Smartphone size={20} className="text-[#D9FF00]" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-1">
                <p className="text-base font-bold text-[#0B1E17]">PeakReadiness</p>
                <span className="px-2 py-0.5 rounded-full bg-[#F4F6F3] text-[10px] font-semibold text-gray-400 uppercase tracking-wider">MVP 1.0</span>
              </div>
              <p className="text-[11px] text-gray-400 mb-3">Training readiness for endurance athletes</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-gray-300">
                <span>Short: PR</span>
                <span>&middot;</span>
                <span>Mock WHOOP Data</span>
                <span>&middot;</span>
                <span>60 days history</span>
              </div>
              <p className="text-[10px] text-gray-300 mt-3 leading-relaxed">
                Not medical advice. Consult a coach or physician before making training decisions.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="h-4" />

      {/* ===== BOTTOM SHEETS ===== */}
      {activeSheet === 'sport' && (
        <SelectionSheet
          title="Sport Focus"
          onClose={() => setActiveSheet(null)}
        >
          <div className="space-y-2">
            {SPORT_OPTIONS.map(opt => (
              <SelectionRow
                key={opt.value}
                icon={<span style={{ color: '#0B1E17' }}>{opt.icon}</span>}
                label={opt.label}
                selected={settings.sportFocus === opt.value}
                onClick={() => { updateSetting('sportFocus', opt.value); setActiveSheet(null); }}
              />
            ))}
          </div>
        </SelectionSheet>
      )}

      {activeSheet === 'goal' && (
        <SelectionSheet
          title="Weekly Training Goal"
          onClose={() => setActiveSheet(null)}
        >
          <div className="space-y-2">
            {GOAL_OPTIONS.map(opt => (
              <SelectionRow
                key={opt.value}
                label={opt.label}
                sub={opt.sub}
                selected={settings.weeklyGoal === opt.value}
                onClick={() => { updateSetting('weeklyGoal', opt.value); setActiveSheet(null); }}
              />
            ))}
          </div>
        </SelectionSheet>
      )}

      {activeSheet === 'objective' && (
        <SelectionSheet
          title="Main Objective"
          onClose={() => setActiveSheet(null)}
        >
          <div className="space-y-2">
            {OBJECTIVE_OPTIONS.map(opt => (
              <SelectionRow
                key={opt.value}
                label={opt.label}
                sub={opt.sub}
                selected={settings.mainObjective === opt.value}
                onClick={() => { updateSetting('mainObjective', opt.value); setActiveSheet(null); }}
              />
            ))}
          </div>
        </SelectionSheet>
      )}

      {activeSheet === 'baseline' && (
        <SelectionSheet
          title="Baseline Period"
          onClose={() => setActiveSheet(null)}
        >
          <div className="space-y-2">
            {BASELINE_OPTIONS.map(opt => (
              <SelectionRow
                key={opt.value}
                label={opt.label}
                sub={opt.sub}
                selected={settings.baselinePeriod === opt.value}
                onClick={() => { updateSetting('baselinePeriod', opt.value); setActiveSheet(null); }}
              />
            ))}
          </div>
        </SelectionSheet>
      )}

      {activeSheet === 'risk' && (
        <SelectionSheet
          title="Risk Sensitivity"
          onClose={() => setActiveSheet(null)}
        >
          <div className="space-y-2">
            {RISK_OPTIONS.map(opt => (
              <SelectionRow
                key={opt.value}
                label={opt.label}
                sub={opt.sub}
                selected={settings.riskSensitivity === opt.value}
                colour={opt.colour}
                onClick={() => { updateSetting('riskSensitivity', opt.value); setActiveSheet(null); }}
              />
            ))}
          </div>
        </SelectionSheet>
      )}

      {/* Saved toast */}
      {savedToast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] bg-[#0B1E17] text-white px-4 py-2.5 rounded-2xl text-sm font-medium shadow-lg flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-200">
          <Check size={14} className="text-[#D9FF00]" />
          Saved
        </div>
      )}
    </AppShell>
  );
}

// ===== COMPONENTS =====

function SectionLabel({ children }: { children: string }) {
  return <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-400 mb-3 ml-1">{children}</p>;
}

function ProfileRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-7 h-7 rounded-lg bg-[#F4F6F3] flex items-center justify-center text-gray-400 flex-shrink-0">{icon}</div>
      <div>
        <p className="text-[10px] text-gray-400 uppercase tracking-wider">{label}</p>
        <p className="text-sm font-semibold text-[#0B1E17]">{value}</p>
      </div>
    </div>
  );
}

function SelectionCard({
  icon,
  label,
  value,
  sub,
  colour = '#0B1E17',
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  colour?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3 text-left hover:bg-gray-50 transition-colors active:scale-[0.99]"
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: `${colour}12`, color: colour }}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] uppercase tracking-wider text-gray-400 mb-0.5">{label}</p>
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold text-[#0B1E17]">{value}</span>
          {sub && <span className="text-[11px] text-gray-400 truncate">{sub}</span>}
        </div>
      </div>
      <ChevronRight size={16} className="text-gray-300 flex-shrink-0" />
    </button>
  );
}

function SelectionSheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      {/* Sheet */}
      <div className="relative w-full max-w-lg bg-white rounded-t-3xl shadow-xl animate-in slide-in-from-bottom-4 duration-300">
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-gray-200" />
        </div>
        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-3">
          <h3 className="text-base font-bold text-[#0B1E17]">{title}</h3>
          <button onClick={onClose} className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider hover:text-gray-600">
            Done
          </button>
        </div>
        {/* Content */}
        <div className="px-5 pb-8 max-h-[60vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

function SelectionRow({
  icon,
  label,
  sub,
  selected,
  colour = '#22C55E',
  onClick,
}: {
  icon?: React.ReactNode;
  label: string;
  sub?: string;
  selected: boolean;
  colour?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 p-3.5 rounded-2xl text-left transition-all ${
        selected ? 'bg-[#0B1E17]' : 'bg-[#F4F6F3] hover:bg-gray-100'
      }`}
    >
      {icon && <div className={selected ? 'text-[#D9FF00]' : 'text-gray-400'}>{icon}</div>}
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold ${selected ? 'text-white' : 'text-[#0B1E17]'}`}>{label}</p>
        {sub && <p className={`text-[11px] ${selected ? 'text-white/60' : 'text-gray-400'}`}>{sub}</p>}
      </div>
      {selected && (
        <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: colour }}>
          <Check size={14} className="text-white" strokeWidth={3} />
        </div>
      )}
    </button>
  );
}

// ===== WHOOP CONNECTION SECTION =====

function WhoopSection() {
  const [connected, setConnected] = useState(false);
  const configured = isWhoopConfigured();

  useEffect(() => {
    setConnected(isAuthenticated());
  }, []);

  const handleConnect = async () => {
    try {
      await initiateAuth();
      // Page redirects — we never return here
    } catch (err) {
      console.error('WHOOP auth initiation failed:', err);
    }
  };

  const handleDisconnect = () => {
    logout();
    setConnected(false);
  };

  return (
    <section className="mb-6">
      <SectionLabel>WHOOP Connection</SectionLabel>
      <div className="bg-white rounded-3xl p-5 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F6F3] flex items-center justify-center flex-shrink-0">
            <Watch size={22} className="text-[#0B1E17]" />
          </div>
          <div className="flex-1">
            {/* Status */}
            <div className="flex items-center gap-2 mb-1">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: connected ? '#22C55E' : configured ? '#F59E0B' : '#94A3B8' }}
              />
              <span className="text-sm font-semibold text-[#0B1E17]">
                {connected ? 'Connected' : configured ? 'Ready to Connect' : 'Mock Data Mode'}
              </span>
            </div>

            {/* Description */}
            <p className="text-xs text-gray-400 leading-relaxed mb-3">
              {connected
                ? 'WHOOP data is active. Sync runs automatically on login.'
                : configured
                ? 'WHOOP is configured. Tap Connect to authorize access to your recovery, strain, and workout data.'
                : 'Using simulated WHOOP-style data. Add VITE_WHOOP_CLIENT_ID to .env to enable WHOOP connection.'}
            </p>

            {/* Action button */}
            {connected ? (
              <button
                onClick={handleDisconnect}
                className="w-full py-3 rounded-2xl border-2 border-red-100 text-red-500 text-sm font-medium hover:bg-red-50 transition-colors flex items-center justify-center gap-2"
              >
                <Unlink size={16} />
                Disconnect WHOOP
              </button>
            ) : configured ? (
              <button
                onClick={handleConnect}
                className="w-full py-3 rounded-2xl bg-[#0B1E17] text-white text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                <Link2 size={16} />
                Connect WHOOP
              </button>
            ) : (
              <button
                disabled
                className="w-full py-3 rounded-2xl bg-[#0B1E17] text-white text-sm font-medium opacity-30 cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Link2 size={16} />
                Connect WHOOP
              </button>
            )}

            {/* Hint text */}
            {!configured && (
              <p className="text-[10px] text-gray-300 mt-2 text-center">
                Set VITE_WHOOP_CLIENT_ID in .env to enable
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Loading() {
  return (
    <div className="min-h-screen bg-[#F4F6F3] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-[#0B1E17] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
