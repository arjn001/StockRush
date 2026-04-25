import type { LearningLessonNode, LearningPathNodeViewModel } from '../../data/learningContent';
import { LearningLessonDetail } from './LearningLessonDetail';
import { LearningPathTree } from './LearningPathTree';

interface LearningPathTabProps {
  activeLesson: LearningLessonNode;
  onSelectLesson: (lessonId: string) => void;
  pathNodesById: Map<string, LearningPathNodeViewModel>;
  pathTree: LearningPathNodeViewModel[];
}

export function LearningPathTab({
  activeLesson,
  onSelectLesson,
  pathNodesById,
  pathTree,
}: LearningPathTabProps) {
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
      <LearningPathTree
        activeLesson={activeLesson}
        onSelectLesson={onSelectLesson}
        pathNodesById={pathNodesById}
        pathTree={pathTree}
      />
      <LearningLessonDetail key={activeLesson.id} lesson={activeLesson} />
    </div>
  );
}
