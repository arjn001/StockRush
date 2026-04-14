import { useEffect, useMemo, useState } from 'react';
import {
  getExternalLearningResources,
  reviewExternalLearningResource,
  type ExternalLearningResource,
} from '../services/externalLearningService';
import { KEY_ARTICLES, LEARNING_LESSONS, type LearningLessonNode } from '../data/learningContent';

function LearnPage() {
  const [activeLessonId, setActiveLessonId] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('lesson') ?? 'risk-diversification';
  });
  const [activeTab, setActiveTab] = useState<'path' | 'articles' | 'api'>('path');
  const [externalResources, setExternalResources] = useState<ExternalLearningResource[]>([]);
  const [externalLoading, setExternalLoading] = useState(false);
  const [externalError, setExternalError] = useState<string | null>(null);
  const [apiFocusInput, setApiFocusInput] = useState('');
  const [apiFocus, setApiFocus] = useState('');
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const rawUser = localStorage.getItem('user');
  const currentUser = useMemo(() => {
    if (!rawUser) {
      return null;
    }

    try {
      return JSON.parse(rawUser);
    } catch {
      return null;
    }
  }, [rawUser]);
  const isModerator = currentUser?.username === 'admin';

  const activeLesson = useMemo(
    () => LEARNING_LESSONS.find((lesson) => lesson.id === activeLessonId) ?? LEARNING_LESSONS[0],
    [activeLessonId]
  );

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

  const rootLessons = useMemo(
    () => LEARNING_LESSONS.filter((lesson) => lesson.parentId === null),
    []
  );

  const childLessonsByParent = useMemo(
    () =>
      LEARNING_LESSONS.reduce<Record<string, LearningLessonNode[]>>((acc, lesson) => {
        if (!lesson.parentId) {
          return acc;
        }

        if (!acc[lesson.parentId]) {
          acc[lesson.parentId] = [];
        }

        acc[lesson.parentId].push(lesson);
        return acc;
      }, {}),
    []
  );

  const completedCount = LEARNING_LESSONS.filter(l => l.status === 'completed').length;
  const progressPercent = Math.round((completedCount / LEARNING_LESSONS.length) * 100);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('lesson', activeLessonId);
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?${params.toString()}`);
  }, [activeLessonId]);

  useEffect(() => {
    if (activeTab !== 'api') {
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
  }, [activeTab, apiFocus]);

  function handleApiFocusSubmit() {
    setApiFocus(apiFocusInput.trim());
  }

  async function handleReviewExternalResource(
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

  function renderLessonNode(lesson: LearningLessonNode, depth = 0) {
    const children = childLessonsByParent[lesson.id] ?? [];
    const isActive = lesson.id === activeLesson.id;
    const offsetClass = depth === 0 ? '' : depth % 2 === 0 ? 'ml-0' : 'ml-4 sm:ml-8 lg:ml-12 border-l-2 border-dashed border-blue/20 pl-4';

    return (
      <div key={lesson.id} className={offsetClass}>
        <button
          type="button"
          disabled={lesson.status === 'locked'}
          onClick={() => lesson.status !== 'locked' && setActiveLessonId(lesson.id)}
          className="group flex w-full items-start gap-3 sm:gap-4 text-left"
        >
          <div className="flex shrink-0 flex-col items-center">
            <div
              className={`flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full border-4 text-[11px] sm:text-xs font-bold shadow-lg transition-transform group-hover:scale-105 ${
                isActive
                  ? 'border-blue bg-blue text-white'
                  : lesson.status === 'completed'
                    ? 'border-green bg-green text-white'
                    : lesson.status === 'active'
                      ? 'border-border bg-surface text-text'
                      : 'border-border bg-surface-alt text-muted'
              }`}
            >
              {lesson.status === 'completed' ? '✓' : lesson.status === 'locked' ? '🔒' : 'NOW'}
            </div>
           {children.length > 0 && (
  <div className="mt-2 h-8 w-0.5 rounded-full bg-gradient-to-b from-blue/40 to-border sm:h-12" />
)}
          </div>
          <div
            className={`flex-1 rounded-2xl border p-4 transition-colors ${
              isActive
                ? 'border-blue bg-blue/10'
                : lesson.status === 'locked'
                  ? 'border-border bg-surface-alt/40 opacity-60'
                  : 'border-border bg-surface-alt hover:bg-surface'
            }`}
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-base font-semibold text-text">{lesson.title}</span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-surface px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-muted">
                  {lesson.topic}
                </span>
                <span className="text-[11px] text-muted">{lesson.minutes}</span>
              </div>
            </div>
            <p className="mt-2 text-sm leading-6 text-muted">{lesson.description}</p>
          </div>
        </button>

        {children.length > 0 && (
          <div className="mt-6 space-y-6">
            {children.map((child) => renderLessonNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-[28px] border border-border bg-surface p-8">
        <div className="inline-flex rounded-full border border-blue/20 bg-blue/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-blue">
          Learning Lab
        </div>
        <h1 className="mt-4 text-4xl font-extrabold text-text">Learning Panel</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
          The lesson graph is client-side, and the panel now has room for reading and API-powered article lanes as the feature is wired back in.
        </p>
      </div>

      <div className="inline-flex rounded-2xl border border-border bg-surface-alt/80 p-1">
        {(['path', 'articles', 'api'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === tab ? 'bg-blue text-white' : 'text-muted hover:text-text'
            }`}
          >
            {tab === 'path' ? 'Learning Path' : tab === 'articles' ? 'Key Articles' : 'API Resources'}
          </button>
        ))}
      </div>

      {activeTab === 'path' ? (
        <div className="space-y-6">
  <div className="rounded-[28px] border border-border bg-surface p-6">
    <div className="flex items-center justify-between mb-3">
      <span className="text-sm font-semibold text-text">Overall Progress</span>
      <span className="text-sm font-semibold text-blue">{progressPercent}%</span>
    </div>
    <div className="h-2 w-full rounded-full bg-surface-alt">
      <div className="h-2 rounded-full bg-blue transition-all" style={{ width: `${progressPercent}%` }} />
    </div>
    <p className="mt-2 text-xs text-muted">{completedCount} of {LEARNING_LESSONS.length} lessons complete</p>
  </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
        <aside className="rounded-[28px] border border-border bg-surface p-6">
          <h2 className="text-lg font-semibold text-text">Lesson Graph</h2>
          <p className="mt-2 text-sm text-muted">
            The node tree below is fully client-side. Clicking a node swaps the lesson detail panel without a page reload.
          </p>
          <div className="mt-6 space-y-6">
            {rootLessons.map((lesson) => renderLessonNode(lesson))}
          </div>
        </aside>

        <section className="rounded-[28px] border border-border bg-surface p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-muted">{activeLesson.topic}</p>
              <h2 className="mt-1 text-2xl font-bold text-text">{activeLesson.title}</h2>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                activeLesson.status === 'completed'
                  ? 'bg-green/10 text-green'
                  : activeLesson.status === 'active'
                    ? 'bg-blue/10 text-blue'
                    : 'bg-surface-alt text-muted'
              }`}
            >
              {activeLesson.status}
            </span>
          </div>

          <div className="mt-6 rounded-2xl border border-border bg-surface-alt p-5">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">Current Focus</h3>
            <p className="mt-3 text-sm leading-7 text-text">{activeLesson.description}</p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
            {activeLesson.sections.map((section) => (
              <div key={section.label} className="rounded-2xl border border-border bg-surface-alt p-5">
                <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">{section.label}</h3>
                <p className="mt-3 text-sm leading-7 text-text">{section.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-dashed border-border bg-surface-alt/60 p-5">
              <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">Primary Visual Slot</h3>
              <p className="mt-3 text-sm leading-6 text-muted">
                Reserved area for a supporting diagram, market illustration, or concept graphic.
              </p>
            </div>
            <div className="rounded-2xl border border-dashed border-border bg-surface-alt/60 p-5">
              <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">Secondary Visual Slot</h3>
              <p className="mt-3 text-sm leading-6 text-muted">
                Reserved area for a chart snippet, annotated screenshot, or side-by-side comparison.
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-border bg-surface-alt/60 p-5">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">Lesson Snapshot</h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <p className="mt-3 text-sm leading-6 text-muted">
                Status: <span className="text-text">{activeLesson.status}</span>
              </p>
              <p className="mt-2 text-sm leading-6 text-muted">
                Estimated time: <span className="text-text">{activeLesson.minutes}</span>
              </p>
            </div>
          </div>
          {activeLesson.quiz && activeLesson.quiz.length > 0 && (
  <div className="mt-4 rounded-2xl border border-border bg-surface p-5">
    <h3 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4">Quick Quiz</h3>
    {activeLesson.quiz.map((q, qi) => (
      <div key={qi} className="mb-6">
        <p className="text-sm font-semibold text-text mb-3">{qi + 1}. {q.question}</p>
        <div className="space-y-2">
          {q.options.map((option, oi) => {
            const isSelected = quizAnswers[qi] === oi;
            const isCorrect = oi === q.correctIndex;
            const showResult = quizSubmitted;
            return (
              <button
                key={oi}
                type="button"
                disabled={quizSubmitted}
                onClick={() => setQuizAnswers(prev => ({ ...prev, [qi]: oi }))}
                className={`w-full text-left rounded-xl border px-4 py-3 text-sm transition-colors ${
                  showResult && isCorrect
                    ? 'border-green bg-green/10 text-green'
                    : showResult && isSelected && !isCorrect
                    ? 'border-red-400 bg-red-400/10 text-red-400'
                    : isSelected
                    ? 'border-blue bg-blue/10 text-blue'
                    : 'border-border bg-surface-alt text-text hover:bg-surface'
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>
    ))}
    {!quizSubmitted ? (
      <button
        type="button"
        onClick={() => setQuizSubmitted(true)}
        disabled={Object.keys(quizAnswers).length < (activeLesson.quiz?.length ?? 0)}
        className="mt-2 rounded-xl bg-blue px-5 py-2 text-sm font-semibold text-white hover:bg-blue/90 disabled:opacity-40"
      >
        Submit Quiz
      </button>
    ) : (
      <div className="mt-3 flex items-center justify-between">
        <p className="text-sm text-green font-semibold">
          {activeLesson.quiz.filter((q, i) => quizAnswers[i] === q.correctIndex).length} / {activeLesson.quiz.length} correct
        </p>
        <button
          type="button"
          onClick={() => { setQuizAnswers({}); setQuizSubmitted(false); }}
          className="rounded-xl border border-border px-4 py-2 text-sm text-muted hover:text-text"
        >
          Retry
        </button>
      </div>
    )}
  </div>
)}
        </section>
      </div>
      </div>
      ) : activeTab === 'articles' ? (
        <section className="rounded-[28px] border border-border bg-surface p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-text">Key Articles</h2>
              <p className="mt-2 text-sm text-muted">
                Short reading cards for learners who want the concept without stepping through the node graph.
              </p>
            </div>
            <span className="rounded-full bg-blue/10 px-3 py-1 text-xs font-semibold text-blue">
              Reading Lane
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {KEY_ARTICLES.map((article) => (
              <article key={article.id} className="rounded-2xl border border-border bg-surface-alt p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full bg-green/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-green">
                    {article.topic}
                  </span>
                  <span className="text-[11px] text-muted">{article.readTime}</span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-text">{article.title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted">{article.summary}</p>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="rounded-[28px] border border-border bg-surface p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-text">API Resources</h2>
              <p className="mt-2 text-sm text-muted">
                Live educational articles combined with market context from the related stock, ETF, or crypto asset.
              </p>
            </div>
            <span className="rounded-full bg-blue/10 px-3 py-1 text-xs font-semibold text-blue">
              NewsAPI + Yahoo
            </span>
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={apiFocusInput}
              onChange={(event) => setApiFocusInput(event.target.value)}
              placeholder="Enter a stock, index, or story topic"
              className="flex-1 rounded-xl border border-border bg-surface-alt px-4 py-3 text-sm text-text placeholder:text-muted focus:border-blue focus:outline-none"
            />
            <button
              type="button"
              onClick={handleApiFocusSubmit}
              className="rounded-xl bg-blue px-4 py-3 text-sm font-semibold text-white hover:bg-blue/90"
            >
              Load Focus
            </button>
          </div>
          {apiFocus && (
            <p className="mt-3 text-xs text-muted">
              Showing API resources for: <span className="text-text">{apiFocus}</span>
            </p>
          )}
          {externalLoading ? (
            <div className="mt-6 text-sm text-muted">Loading external learning resources...</div>
          ) : externalError ? (
            <div className="mt-6 text-sm text-red-400">{externalError}</div>
          ) : externalResources.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-border bg-surface-alt p-5 text-sm text-muted">
              No external resources are available yet.
            </div>
          ) : (
            <div className="mt-6 space-y-8">
              {resourcesByCategory.map(([category, resources]) => (
              <div key={category}>
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-widest text-muted">
                  {category}
                </h3>
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {resources.map((resource) => (
                <article key={resource.id} className="overflow-hidden rounded-2xl border border-border bg-surface-alt">
                  {resource.imageUrl && resource.status === 'ok' && (
                    <div
                      className="h-40 w-full bg-cover bg-center"
                      style={{
                        backgroundImage: `linear-gradient(rgba(10,14,26,0.15), rgba(10,14,26,0.45)), url(${resource.imageUrl})`,
                      }}
                    />
                  )}

                  <div className="p-5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="rounded-full bg-green/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-green">
                        {resource.status === 'ok' ? (resource.source ?? 'NewsAPI') : resource.objective}
                      </span>
                      <span className="text-[11px] text-muted">
                        {resource.publishedAt
                          ? new Date(resource.publishedAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })
                          : resource.status.toUpperCase()}
                      </span>
                    </div>

                    <h3 className="mt-4 text-lg font-semibold text-text">
                      {resource.title ?? resource.objective}
                    </h3>

                    {resource.moderation?.status === 'approved' && (
                      <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-green/30 bg-green/10 px-3 py-1 text-[11px] font-medium text-green">
                        <span aria-hidden="true">✓</span>
                        <span>Moderator approved</span>
                      </div>
                    )}

                    <p className="mt-3 text-sm leading-7 text-muted">
                      {resource.summary ?? resource.reason ?? 'No summary available.'}
                    </p>

                    {resource.relatedMarket && (
                      <div className="mt-4 rounded-xl border border-border bg-surface p-3">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <div className="text-xs font-semibold text-text">
                                {resource.relatedMarket.symbol}
                              </div>
                              <span className="rounded-full bg-blue/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-blue">
                                {resource.relatedMarket.market_type}
                              </span>
                            </div>
                            <div className="text-[11px] text-muted">{resource.relatedMarket.name}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-semibold text-text">
                              {Number.isFinite(resource.relatedMarket.price)
                                ? `$${resource.relatedMarket.price.toFixed(2)}`
                                : 'Price unavailable'}
                            </div>
                            {Number.isFinite(resource.relatedMarket.change_24h) && (
                              <div
                                className={`text-[11px] font-medium ${
                                  resource.relatedMarket.change_24h >= 0 ? 'text-green' : 'text-red'
                                }`}
                              >
                                {resource.relatedMarket.change_24h >= 0 ? '+' : ''}
                                {resource.relatedMarket.change_24h.toFixed(2)}%
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="mt-3 text-[11px] text-muted">
                          {resource.relatedMarket.resolutionSource === 'fallback'
                            ? 'Matched to a fallback market proxy for this topic.'
                            : `Matched from article reference: ${resource.relatedMarket.matchedOn}`}
                        </div>
                      </div>
                    )}

                    {resource.articleUrl ? (
                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <a
                          href={resource.articleUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center rounded-lg bg-blue px-4 py-2 text-sm font-semibold text-white hover:bg-blue/90"
                        >
                          Read Full Article
                        </a>
                        {isModerator && resource.status === 'ok' && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleReviewExternalResource(resource.id, resource.articleUrl!, 'approved')
                              }
                              className="rounded-lg bg-green px-3 py-2 text-xs font-semibold text-white hover:bg-green-dim"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleReviewExternalResource(resource.id, resource.articleUrl!, 'rejected')
                              }
                              className="rounded-lg bg-red px-3 py-2 text-xs font-semibold text-white hover:bg-red/80"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="mt-5 text-xs text-red-400">
                        {resource.reason ?? 'No article available for this topic yet.'}
                      </div>
                    )}
                  </div>
                </article>
              ))}
                </div>
              </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default LearnPage;
