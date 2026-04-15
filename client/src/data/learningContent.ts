export interface LearningSection {
  label: string;
  body: string;
}

export type LearningLessonStatus = 'completed' | 'active' | 'locked';

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}
export interface LearningLessonNode {
  id: string;
  parentId: string | null;
  title: string;
  topic: string;
  description: string;
  minutes: string;
  sections: LearningSection[];
  status: LearningLessonStatus;
  quiz?: QuizQuestion[];
}

export interface LearningPathNodeViewModel {
  id: string;
  parentId: string | null;
  title: string;
  topic: string;
  minutes: string;
  description: string;
  status: LearningLessonStatus;
  statusLabel: string;
  isSelectable: boolean;
  children: LearningPathNodeViewModel[];
}

export const LEARNING_LESSONS: LearningLessonNode[] = [
  {
    id: 'stocks-101',
    parentId: null,
    title: 'Stocks 101',
    topic: 'Core Concepts',
    description: 'Learn what a stock represents and why the market values ownership the way it does.',
    minutes: '3 min',
    sections: [
      {
        label: 'What It Means',
        body: 'A stock is an ownership slice of a company. Buying a share means you own a tiny part of the business.',
      },
      {
        label: 'Why It Matters',
        body: 'Ownership gives beginners a clearer frame for price moves, risk, and long-term investing decisions.',
      },
      {
        label: 'Watch For',
        body: 'Owning a stock does not guarantee profit. Market price still depends on what buyers and sellers are willing to pay.',
      },
    ],
    status: 'completed',
  },
  {
    id: 'risk-diversification',
    parentId: 'stocks-101',
    title: 'Risk and Diversification',
    topic: 'Portfolio Basics',
    description: 'See why spreading positions matters and how concentration can change the shape of a portfolio.',
    minutes: '4 min',
    sections: [
      {
        label: 'What It Means',
        body: 'Diversification spreads your capital across multiple ideas so one position does not dominate the outcome.',
      },
      {
        label: 'Why It Matters',
        body: 'A concentrated portfolio can swing hard on one bad earnings report, one sector selloff, or one wrong thesis.',
      },
      {
        label: 'Watch For',
        body: 'Diversification lowers concentration risk, but it does not remove volatility or guarantee positive returns.',
      },
    ],
    status: 'active',
    quiz: [
  {
    question: 'What is the main goal of diversification?',
    options: [
      'Maximize returns on a single stock',
      'Spread risk across multiple positions',
      'Avoid investing in crypto',
      'Focus on one sector only',
    ],
    correctIndex: 1,
  },
  {
    question: 'What does a concentrated portfolio mean?',
    options: [
      'Investing in many different sectors',
      'Holding mostly cash',
      'Having most capital in few positions',
      'Only buying index funds',
    ],
    correctIndex: 2,
  },
],
  },
  {
    id: 'price-charts',
    parentId: 'stocks-101',
    title: 'Reading Price Charts',
    topic: 'Market Literacy',
    description: 'Use timeframe and trend to read a chart without reacting to every short-term move.',
    minutes: '4 min',
    sections: [
      {
        label: 'What It Means',
        body: 'A price chart is a visual timeline of how an asset moved over a chosen period.',
      },
      {
        label: 'Why It Matters',
        body: 'Changing the timeframe reveals whether a dramatic move is noise, a pullback, or part of a larger trend.',
      },
      {
        label: 'Watch For',
        body: 'Short windows can exaggerate noise. Always check context before reading too much into one move.',
      },
    ],
    status: 'locked',
  },
];

export const KEY_ARTICLES = [
  {
    id: 'ownership',
    topic: 'Core Concepts',
    readTime: '2 min read',
    title: 'What Owning a Stock Really Means',
    summary: 'A stock represents ownership, not a loan. That framing helps beginners understand why price moves and risk are tied to market expectations.',
  },
  {
    id: 'diversification',
    topic: 'Portfolio Basics',
    readTime: '3 min read',
    title: 'Why Diversification Matters Early',
    summary: 'Spreading exposure can reduce the damage from one bad position and helps beginners avoid concentration mistakes too early.',
  },
  {
    id: 'timeframe',
    topic: 'Market Literacy',
    readTime: '3 min read',
    title: 'How Timeframe Changes a Price Story',
    summary: 'A one-day move and a one-year trend can say very different things. Timeframe is often the first thing to check before reacting.',
  },
];

export function getCurrentLearningLesson() {
  return LEARNING_LESSONS.find((lesson) => lesson.status === 'active') ?? LEARNING_LESSONS[0];
}

export function getLearningLessonStatusLabel(status: LearningLessonStatus) {
  switch (status) {
    case 'completed':
      return 'Completed';
    case 'active':
      return 'Current';
    case 'locked':
      return 'Locked';
  }
}

export function buildLearningPathViewModel(
  lessons: LearningLessonNode[] = LEARNING_LESSONS
): LearningPathNodeViewModel[] {
  const nodesById = new Map<string, LearningPathNodeViewModel>();

  for (const lesson of lessons) {
    nodesById.set(lesson.id, {
      id: lesson.id,
      parentId: lesson.parentId,
      title: lesson.title,
      topic: lesson.topic,
      minutes: lesson.minutes,
      description: lesson.description,
      status: lesson.status,
      statusLabel: getLearningLessonStatusLabel(lesson.status),
      isSelectable: lesson.status !== 'locked',
      children: [],
    });
  }

  const roots: LearningPathNodeViewModel[] = [];

  for (const node of nodesById.values()) {
    if (!node.parentId) {
      roots.push(node);
      continue;
    }

    const parent = nodesById.get(node.parentId);
    if (!parent) {
      roots.push(node);
      continue;
    }

    parent.children.push(node);
  }

  return roots;
}
