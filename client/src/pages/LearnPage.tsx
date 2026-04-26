import { useState } from 'react';
import { LearningApiResourcesTab } from '../components/learning/LearningApiResourcesTab';
import { LearningArticlesTab } from '../components/learning/LearningArticlesTab';
import { LearningPathTab } from '../components/learning/LearningPathTab';
import { AIChatPanel } from '../components/learning/AIChatPanel';
import { useExternalLearningResources } from '../hooks/useExternalLearningResources';
import { useLearningLessonSelection } from '../hooks/useLearningLessonSelection';

type LearningTab = 'path' | 'articles' | 'api' | 'chat';

const LEARNING_TABS: { id: LearningTab; label: string }[] = [
  { id: 'path', label: 'Learning Path' },
  { id: 'articles', label: 'Key Articles' },
  { id: 'api', label: 'API Resources' },
  { id: 'chat', label: '✦ Ask AI' },
];

function LearnPage() {
  const [activeTab, setActiveTab] = useState<LearningTab>('path');
  const { activeLesson, pathNodesById, pathTree, setActiveLessonId } = useLearningLessonSelection();
  const externalResources = useExternalLearningResources({ enabled: activeTab === 'api' });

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
        {LEARNING_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === tab.id ? 'bg-blue text-white' : 'text-muted hover:text-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'path' ? (
        <LearningPathTab
          activeLesson={activeLesson}
          onSelectLesson={setActiveLessonId}
          pathNodesById={pathNodesById}
          pathTree={pathTree}
        />
      ) : activeTab === 'articles' ? (
        <LearningArticlesTab />
      ) : activeTab === 'chat' ? (
        <AIChatPanel />
      ) : (
        <LearningApiResourcesTab {...externalResources} />
      )}
    </div>
  );
}

export default LearnPage;
