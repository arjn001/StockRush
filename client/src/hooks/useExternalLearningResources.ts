import { useEffect, useMemo, useState } from 'react';
import {
  getExternalLearningResources,
  reviewExternalLearningResource,
  type ExternalLearningResource,
} from '../services/externalLearningService';
import { useCurrentUser } from './useCurrentUser';

interface UseExternalLearningResourcesOptions {
  enabled: boolean;
}

export function useExternalLearningResources({ enabled }: UseExternalLearningResourcesOptions) {
  const [externalResources, setExternalResources] = useState<ExternalLearningResource[]>([]);
  const [externalLoading, setExternalLoading] = useState(false);
  const [externalError, setExternalError] = useState<string | null>(null);
  const [apiFocusInput, setApiFocusInput] = useState('');
  const [apiFocus, setApiFocus] = useState('');

  const currentUser = useCurrentUser();
  const canReview = currentUser?.username === 'admin';

  const resourcesByCategory = useMemo(() => {
    const groups: Record<string, ExternalLearningResource[]> = {};
    for (const resource of externalResources) {
      const category = resource.queryCategory ?? resource.objective;
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(resource);
    }
    return Object.entries(groups);
  }, [externalResources]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let cancelled = false;

    async function loadExternalResources() {
      try {
        setExternalLoading(true);
        setExternalError(null);
        const resources = await getExternalLearningResources(apiFocus);
        if (!cancelled) {
          setExternalResources(resources);
        }
      } catch (err) {
        if (!cancelled) {
          setExternalError(err instanceof Error ? err.message : 'Failed to load external resources');
        }
      } finally {
        if (!cancelled) {
          setExternalLoading(false);
        }
      }
    }

    loadExternalResources();
    return () => {
      cancelled = true;
    };
  }, [enabled, apiFocus]);

  function applyApiFocus() {
    setApiFocus(apiFocusInput.trim());
  }

  async function reviewResource(
    resourceId: string,
    articleUrl: string,
    status: 'approved' | 'rejected'
  ) {
    try {
      await reviewExternalLearningResource(resourceId, articleUrl, status);
      setExternalResources(await getExternalLearningResources(apiFocus));
    } catch (err) {
      setExternalError(err instanceof Error ? err.message : 'Failed to review external resource');
    }
  }

  return {
    apiFocus,
    apiFocusInput,
    applyApiFocus,
    canReview,
    externalError,
    externalLoading,
    externalResources,
    resourcesByCategory,
    reviewResource,
    setApiFocusInput,
  };
}
