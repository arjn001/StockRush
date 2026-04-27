import { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'sonner';

function SettingsPage() {
  const { theme: appliedTheme, setTheme, applySettings } = useTheme();
const [theme, setLocalTheme] = useState(() => {
  const saved = localStorage.getItem('settings');
  return saved ? JSON.parse(saved).theme ?? 'dark' : 'dark';
});
  const [density, setDensity] = useState(() => {
  const saved = localStorage.getItem('settings');
  return saved ? JSON.parse(saved).density ?? 'comfortable' : 'comfortable';
});
const [fontSize, setFontSize] = useState(() => {
  const saved = localStorage.getItem('settings');
  return saved ? JSON.parse(saved).fontSize ?? 'medium' : 'medium';
});
const [defaultPage, setDefaultPage] = useState(() => {
  const saved = localStorage.getItem('settings');
  return saved ? JSON.parse(saved).defaultPage ?? 'dashboard' : 'dashboard';
});

function handleSave() {
  localStorage.setItem('settings', JSON.stringify({ theme, density, fontSize, defaultPage }));
  setTheme(theme as 'dark' | 'light' | 'pink' | 'blue' | 'purple' | 'red' );
  applySettings();
  toast.success('Settings saved!');
}


    return (
    <div className="p-8 max-w-2xl mx-auto space-y-6">
      <div className="rounded-[28px] border border-border bg-surface p-8">
        <div className="inline-flex rounded-full border border-blue/20 bg-blue/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-blue">
          Settings
        </div>
        <h1 className="mt-4 text-4xl font-extrabold text-text">Preferences</h1>
        <p className="mt-2 text-sm text-muted">Customize your StockRush experience</p>
      </div>

      <div className="rounded-[28px] border border-border bg-surface p-6 space-y-6">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-3">Theme</h2>
          <div className="flex gap-3">
            {['dark', 'light','pink', 'blue', 'purple', 'red', ].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setLocalTheme(t)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                  theme === t ? 'bg-blue text-white border-blue' : 'border-border text-muted hover:text-text'
                }`}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-3">Density</h2>
          <div className="flex gap-3">
            {['compact', 'comfortable'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDensity(d)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                  density === d ? 'bg-blue text-white border-blue' : 'border-border text-muted hover:text-text'
                }`}
              >
                {d.charAt(0).toUpperCase() + d.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-3">Font Size</h2>
          <div className="flex gap-3">
            {['small', 'medium', 'large'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFontSize(f)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                  fontSize === f ? 'bg-blue text-white border-blue' : 'border-border text-muted hover:text-text'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-3">Default Landing Page</h2>
          <div className="flex gap-3 flex-wrap">
            {['dashboard', 'markets', 'portfolio', 'watchlist'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setDefaultPage(p)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                  defaultPage === p ? 'bg-blue text-white border-blue' : 'border-border text-muted hover:text-text'
                }`}
              >
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="w-full rounded-xl bg-blue px-4 py-3 text-sm font-semibold text-white hover:bg-blue/90 transition-colors"
        >
          Save Preferences
        </button>
      </div>
    </div>
  );
}

export default SettingsPage;