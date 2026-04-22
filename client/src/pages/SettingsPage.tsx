import { useState } from 'react';
import { toast } from 'sonner';

function SettingsPage() {
  const [theme, setTheme] = useState('dark');
  const [density, setDensity] = useState('comfortable');
  const [fontSize, setFontSize] = useState('medium');
  const [defaultPage, setDefaultPage] = useState('dashboard');

  function handleSave() {
    localStorage.setItem('settings', JSON.stringify({ theme, density, fontSize, defaultPage }));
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
            {['dark', 'light'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                  theme === t ? 'bg-blue text-white border-blue' : 'border-border text-muted hover:text-text'
                }`}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </div>