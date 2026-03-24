import { useEffect, useMemo, useState } from 'react';
import {
  getExternalLearningResources,
  type ExternalLearningResource,
} from '../../../services/externalLearningService';

interface ApprovedReadingWidgetProps {
  config: Record<string, unknown>;
}

function ApprovedReadingWidget({ config: _config }: ApprovedReadingWidgetProps) {
  const [resources, setResources] = useState<ExternalLearningResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchResources() {
      try {
        setLoading(true);
        setError(null);
        const data = await getExternalLearningResources();
        if (!cancelled) {
          setResources(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load approved reading');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchResources();
    return () => {
      cancelled = true;
    };
  }, []);

  const approvedResources = useMemo(
    () =>
      resources
        .filter(
          (resource) =>
            resource.status === 'ok' &&
            resource.articleUrl &&
            resource.moderation?.status === 'approved'
        )
        .sort((left, right) => {
          const leftTime = left.publishedAt ? new Date(left.publishedAt).getTime() : 0;
          const rightTime = right.publishedAt ? new Date(right.publishedAt).getTime() : 0;
          return rightTime - leftTime;
        })
        .slice(0, 2),
    [resources]
  );

  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <span className="text-sm text-muted">Loading approved reading...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full w-full items-center justify-center p-4 text-center">
        <span className="text-xs text-red-400">{error}</span>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-muted">Approved Reading</p>
          <h3 className="mt-1 text-lg font-semibold text-text">Editor-vetted articles</h3>
          <p className="mt-1 text-xs text-muted">
            Read market explainers that have already been approved for learners.
          </p>
        </div>
        <span className="rounded-full bg-green/10 px-2 py-1 text-[10px] font-semibold text-green">
          Reviewed
        </span>
      </div>

      {approvedResources.length === 0 ? (
        <div className="mt-4 flex flex-1 items-center justify-center rounded-xl border border-border bg-surface-alt p-4 text-center text-xs text-muted">
          No moderator-approved articles are available yet.
        </div>
      ) : (
        <div
          className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto"
          style={{ scrollbarWidth: 'none' }}
        >
          {approvedResources.map((resource) => (
            <article
              key={`${resource.id}-${resource.articleUrl}`}
              className="rounded-xl border border-border bg-surface-alt p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full bg-green/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-green">
                  Approved
                </span>
                <span className="text-[11px] text-muted">{resource.source ?? 'NewsAPI'}</span>
              </div>

              <h4 className="mt-3 line-clamp-2 text-sm font-semibold text-text">
                {resource.title ?? resource.objective}
              </h4>

              <p className="mt-2 line-clamp-3 text-xs leading-6 text-muted">
                {resource.summary ?? 'No summary available.'}
              </p>

              {resource.relatedMarket && (
                <div className="mt-3 flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2">
                  <div>
                    <div className="text-xs font-semibold text-text">
                      {resource.relatedMarket.symbol}
                    </div>
                    <div className="text-[11px] text-muted">{resource.relatedMarket.name}</div>
                  </div>
                  <span className="rounded-full bg-blue/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-blue">
                    {resource.relatedMarket.market_type}
                  </span>
                </div>
              )}

              <a
                href={resource.articleUrl ?? '#'}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center text-xs font-semibold text-blue hover:text-blue/80"
              >
                Open article
              </a>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default ApprovedReadingWidget;
