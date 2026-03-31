import { useEffect, useMemo, useState } from 'react';
import { LEARNING_LESSONS, type LearningLessonNode } from '../data/learningContent';

const DEFAULT_LESSON_ID = 'risk-diversification';

function getInitialLessonId() {
  const params = new URLSearchParams(window.location.search);
  return params.get('lesson') ?? DEFAULT_LESSON_ID;
}

export function useLearningLessonSelection() {
  const [activeLessonId, setActiveLessonId] = useState(getInitialLessonId);

  const activeLesson = useMemo(
    () => LEARNING_LESSONS.find((lesson) => lesson.id === activeLessonId) ?? LEARNING_LESSONS[0],
    [activeLessonId]
  );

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

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('lesson', activeLesson.id);
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?${params.toString()}`);
  }, [activeLesson.id]);

  return {
    activeLesson,
    activeLessonId,
    childLessonsByParent,
    rootLessons,
    setActiveLessonId,
  };
}
