import { useState } from 'react';
import { toast } from 'sonner';
import { getAuthHeaders } from '../../services/authService';
import type { LearningLessonNode } from '../../data/learningContent';

interface LearningLessonDetailProps {
  lesson: LearningLessonNode;
}

export function LearningLessonDetail({ lesson }: LearningLessonDetailProps) {
  const [completed, setCompleted] = useState(lesson.status === 'completed');
  const [completing, setCompleting] = useState(false);

  async function handleComplete() {
    if (completed || completing) return;
    setCompleting(true);
    try {
      const res = await fetch('/api/v1/learning/complete', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ lessonId: lesson.id }),
      });
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();

      const raw = localStorage.getItem('user');
      if (raw) {
        const u = JSON.parse(raw);
        localStorage.setItem('user', JSON.stringify({ ...u, xp: data.xp, level: data.level }));
        window.dispatchEvent(new Event('storage'));
      }

      setCompleted(true);
      toast.success(`+25 XP earned! Total: ${data.xp.toLocaleString()} XP`);
    } catch {
      toast.error('Could not award XP — try again');
    } finally {
      setCompleting(false);
    }
  }

  return (
    <section className="rounded-[28px] border border-border bg-surface p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-muted">{lesson.topic}</p>
          <h2 className="mt-1 text-2xl font-bold text-text">{lesson.title}</h2>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              completed
                ? 'bg-green/10 text-green'
                : lesson.status === 'active'
                  ? 'bg-blue/10 text-blue'
                  : 'bg-surface-alt text-muted'
            }`}
          >
            {completed ? 'completed' : lesson.status}
          </span>
          {!completed && (
            <button
              onClick={handleComplete}
              disabled={completing}
              className="rounded-full bg-blue px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue/80 disabled:opacity-50 transition-colors"
            >
              {completing ? '...' : 'Complete Lesson +25 XP'}
            </button>
          )}
          {completed && (
            <span className="rounded-full bg-green/10 px-4 py-1.5 text-xs font-semibold text-green">
              ✓ +25 XP Earned
            </span>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-border bg-surface-alt p-5">
        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">Current Focus</h3>
        <p className="mt-3 text-sm leading-7 text-text">{lesson.description}</p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        {lesson.sections.map((section) => (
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
            Status: <span className="text-text">{lesson.status}</span>
          </p>
          <p className="mt-2 text-sm leading-6 text-muted">
            Estimated time: <span className="text-text">{lesson.minutes}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
