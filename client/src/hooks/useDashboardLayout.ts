import { useState, useEffect, useCallback } from 'react';
import { getDashboardLayout, saveDashboardLayout } from '../services/dashboardService';
import { DEFAULT_WIDGETS } from '../types/dashboard';
import type { DashboardWidget } from '../types/dashboard';

const CURRENT_SCHEMA_VERSION = 1;

/**
 * Forward-migrate a saved layout from an older schema version to the current one.
 * Each version bump adds a migration step in the chain.
 */
function migrateLayout(widgets: DashboardWidget[], fromVersion: number): DashboardWidget[] {
  const migrated = widgets;
  // Future migrations:
  // if (fromVersion < 2) { migrated = migrateV1toV2(migrated); }
  // if (fromVersion < 3) { migrated = migrateV2toV3(migrated); }
  void fromVersion; // suppress unused warning for now
  return migrated;
}

export function useDashboardLayout() {
  const [widgets, setWidgets] = useState<DashboardWidget[]>(DEFAULT_WIDGETS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load saved layout on mount
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const saved = await getDashboardLayout();
        if (!cancelled && saved) {
          const migrated = migrateLayout(saved.widgets, saved.schemaVersion);
          setWidgets(migrated);
        }
      } catch (err){
        console.error('Failed to load dashboard layout:', err);
        setError('Could not load your saved layout. Using defaults.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  // Save current widget state to server
  const save = useCallback(async (currentWidgets: DashboardWidget[]) => {
    setSaving(true);
    try {
      await saveDashboardLayout(currentWidgets, CURRENT_SCHEMA_VERSION);
    } catch (err) {
      console.error('Failed to save dashboard layout:', err);
      setError('Could not save layout. Check your connection.');
    } finally {
      setSaving(false);
    }
  }, []);

  return { widgets, setWidgets, loading, saving, save, error };
}
