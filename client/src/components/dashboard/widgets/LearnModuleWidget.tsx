import { Link } from 'react-router-dom';
import { LEARNING_LESSONS, getCurrentLearningLesson } from '../../../data/learningContent';

interface LearnModuleWidgetProps {
  config: Record<string, unknown>;
}

function LearnModuleWidget({ config: _config }: LearnModuleWidgetProps) {
  const currentLesson = getCurrentLearningLesson();
  const completedLessons = LEARNING_LESSONS.filter((lesson) => lesson.status === 'completed').length;
  const totalLessons = LEARNING_LESSONS.length;
  const progressPercent = Math.round((completedLessons / totalLessons) * 100);

  return (
    <div className="flex h-full w-full flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-muted">Learning Lab</p>
          <h3 className="mt-1 text-lg font-semibold text-text">{currentLesson.title}</h3>
          <p className="mt-1 text-xs text-muted">{currentLesson.description}</p>
        </div>
        <span className="rounded-full bg-blue/10 px-2 py-1 text-[10px] font-semibold text-blue">
          {currentLesson.minutes}
        </span>
      </div>

      <div className="mt-4 rounded-xl border border-border bg-surface-alt p-3">
        <div className="flex items-center justify-between text-[11px] text-muted">
          <span>Course progress</span>
          <span>{completedLessons}/{totalLessons} complete</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface">
          <div className="h-full rounded-full bg-blue" style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-surface-alt p-3">
          <div className="text-[10px] uppercase tracking-widest text-muted">Topic</div>
          <div className="mt-2 text-sm font-semibold text-text">{currentLesson.topic}</div>
        </div>
        <div className="rounded-xl border border-border bg-surface-alt p-3">
          <div className="text-[10px] uppercase tracking-widest text-muted">Sections</div>
          <div className="mt-2 text-sm font-semibold text-text">{currentLesson.sections.length}</div>
        </div>
      </div>

      <Link
        to={`/learn?lesson=${currentLesson.id}`}
        className="mt-auto inline-flex items-center justify-center rounded-lg bg-blue px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue/90"
      >
        Open Learning Panel
      </Link>
    </div>
  );
}

export default LearnModuleWidget;
