import { useMemo, useState } from 'react';

interface LessonNode {
  id: string;
  parentId: string | null;
  title: string;
  topic: string;
  description: string;
  status: 'completed' | 'active' | 'locked';
}

const LESSONS: LessonNode[] = [
  {
    id: 'stocks-101',
    parentId: null,
    title: 'Stocks 101',
    topic: 'Core Concepts',
    description: 'Learn what a stock represents and why the market values ownership the way it does.',
    status: 'completed',
  },
  {
    id: 'risk-diversification',
    parentId: 'stocks-101',
    title: 'Risk and Diversification',
    topic: 'Portfolio Basics',
    description: 'See why spreading positions matters and how concentration can change the shape of a portfolio.',
    status: 'active',
  },
  {
    id: 'price-charts',
    parentId: 'stocks-101',
    title: 'Reading Price Charts',
    topic: 'Market Literacy',
    description: 'Use timeframe and trend to read a chart without reacting to every short-term move.',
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

    return (
      <div key={lesson.id} className={depth === 0 ? '' : 'ml-8 lg:ml-12'}>
        <button
          type="button"
          disabled={lesson.status === 'locked'}
          onClick={() => lesson.status !== 'locked' && setActiveLessonId(lesson.id)}
          className="group flex w-full items-center gap-4 text-left"
        >
          <div
            className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 text-xs font-bold ${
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
          <div
            className={`flex-1 rounded-2xl border p-4 ${
              isActive
                ? 'border-blue bg-blue/10'
                : lesson.status === 'locked'
                  ? 'border-border bg-surface-alt/40 opacity-60'
                  : 'border-border bg-surface-alt hover:bg-surface'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-base font-semibold text-text">{lesson.title}</span>
              <span className="text-[10px] uppercase tracking-widest text-muted">{lesson.topic}</span>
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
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
        </section>
      </div>
    </div>
  );
}

export default LearnPage;
