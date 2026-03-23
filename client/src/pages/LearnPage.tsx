import { useMemo, useState } from 'react';

interface LessonNode {
  id: string;
  parentId: string | null;
  title: string;
  topic: string;
  description: string;
  minutes: string;
  status: 'completed' | 'active' | 'locked';
}

const LESSONS: LessonNode[] = [
  {
    id: 'stocks-101',
    parentId: null,
    title: 'Stocks 101',
    topic: 'Core Concepts',
    description: 'Learn what a stock represents and why the market values ownership the way it does.',
    minutes: '3 min',
    status: 'completed',
  },
  {
    id: 'risk-diversification',
    parentId: 'stocks-101',
    title: 'Risk and Diversification',
    topic: 'Portfolio Basics',
    description: 'See why spreading positions matters and how concentration can change the shape of a portfolio.',
    minutes: '4 min',
    status: 'active',
  },
  {
    id: 'price-charts',
    parentId: 'stocks-101',
    title: 'Reading Price Charts',
    topic: 'Market Literacy',
    description: 'Use timeframe and trend to read a chart without reacting to every short-term move.',
    minutes: '4 min',
    status: 'locked',
  },
];

function LearnPage() {
  const [activeLessonId, setActiveLessonId] = useState('risk-diversification');

  const activeLesson = useMemo(
    () => LESSONS.find((lesson) => lesson.id === activeLessonId) ?? LESSONS[0],
    [activeLessonId]
  );

  const rootLessons = useMemo(
    () => LESSONS.filter((lesson) => lesson.parentId === null),
    []
  );

  const childLessonsByParent = useMemo(
    () =>
      LESSONS.reduce<Record<string, LessonNode[]>>((acc, lesson) => {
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

  function renderLessonNode(lesson: LessonNode, depth = 0): JSX.Element {
    const children = childLessonsByParent[lesson.id] ?? [];
    const isActive = lesson.id === activeLesson.id;
    const offsetClass = depth === 0 ? '' : depth % 2 === 0 ? 'ml-0' : 'ml-6 sm:ml-10 lg:ml-14';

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
              {lesson.status === 'completed' ? 'Done' : lesson.status === 'locked' ? 'Lock' : 'Now'}
            </div>
            {children.length > 0 && (
              <div className="mt-2 h-8 w-1 rounded-full bg-border sm:h-10" />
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
          This first task-1 step adds a client-side lesson graph. Selecting a node only updates local state, so the page no longer depends on navigation to switch lessons.
        </p>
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

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-dashed border-border bg-surface-alt/60 p-5">
              <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">Visual Slot</h3>
              <p className="mt-3 text-sm leading-6 text-muted">
                Reserved area for a supporting diagram, market illustration, or concept graphic.
              </p>
            </div>
            <div className="rounded-2xl border border-dashed border-border bg-surface-alt/60 p-5">
              <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">Lesson Snapshot</h3>
              <p className="mt-3 text-sm leading-6 text-muted">
                Status: <span className="text-text">{activeLesson.status}</span>
              </p>
              <p className="mt-2 text-sm leading-6 text-muted">
                Estimated time: <span className="text-text">{activeLesson.minutes}</span>
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default LearnPage;
