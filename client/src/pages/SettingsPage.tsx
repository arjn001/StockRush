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
