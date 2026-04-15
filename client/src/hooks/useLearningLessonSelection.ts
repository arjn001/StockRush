import { useEffect, useMemo, useState } from 'react';
import {
  buildLearningPathViewModel,
  LEARNING_LESSONS,
  type LearningPathNodeViewModel,
} from '../data/learningContent';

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

  const pathTree = useMemo(() => buildLearningPathViewModel(), []);

  const pathNodesById = useMemo(() => {
    const nodes = new Map<string, LearningPathNodeViewModel>();

    function visit(node: LearningPathNodeViewModel) {
      nodes.set(node.id, node);
      node.children.forEach(visit);
    }

    pathTree.forEach(visit);
    return nodes;
  }, [pathTree]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('lesson', activeLesson.id);
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?${params.toString()}`);
  }, [activeLesson.id]);

  return {
    activeLesson,
    activeLessonId,
    pathNodesById,
    pathTree,
    setActiveLessonId,
  };
}
