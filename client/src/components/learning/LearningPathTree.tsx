import type { LearningLessonNode, LearningPathNodeViewModel } from '../../data/learningContent';

interface LearningPathTreeProps {
  activeLesson: LearningLessonNode;
  onSelectLesson: (lessonId: string) => void;
  pathNodesById: Map<string, LearningPathNodeViewModel>;
  pathTree: LearningPathNodeViewModel[];
}

function renderLessonNode(
  node: LearningPathNodeViewModel,
  activeLesson: LearningLessonNode,
  onSelectLesson: (lessonId: string) => void,
  pathNodesById: Map<string, LearningPathNodeViewModel>,
  depth = 0
) {
  const lesson = pathNodesById.get(node.id) ?? activeLesson;
  const children = node.children;
  const isActive = node.id === activeLesson.id;
  const offsetClass = depth === 0 ? '' : depth % 2 === 0 ? 'ml-0' : 'ml-6 sm:ml-10 lg:ml-14';

  return (
    <div key={node.id} className={offsetClass}>
      <button
        type="button"
        disabled={!node.isSelectable}
        onClick={() => node.isSelectable && onSelectLesson(node.id)}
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
            {node.status === 'completed' ? 'Done' : node.status === 'locked' ? 'Lock' : 'Now'}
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
          {children.map((child) =>
            renderLessonNode(child, activeLesson, onSelectLesson, pathNodesById, depth + 1)
          )}
        </div>
      )}
    </div>
  );
}

export function LearningPathTree({
  activeLesson,
  onSelectLesson,
  pathNodesById,
  pathTree,
}: LearningPathTreeProps) {
  return (
    <aside className="rounded-[28px] border border-border bg-surface p-6">
      <h2 className="text-lg font-semibold text-text">Lesson Graph</h2>
      <p className="mt-2 text-sm text-muted">
        The node tree below is fully client-side. Clicking a node swaps the lesson detail panel without a page reload.
      </p>
      <div className="mt-6 space-y-6">
        {pathTree.map((node) => renderLessonNode(node, activeLesson, onSelectLesson, pathNodesById))}
      </div>
    </aside>
  );
}
