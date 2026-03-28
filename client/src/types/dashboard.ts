export type WidgetType =
  | 'line-chart'
  | 'price-card'
  | 'portfolio-summary'
  | 'learn-module'
  | 'approved-reading'
  | 'quick-links'
  | 'placeholder';
// Future types: 'news-recap' | 'video-of-day' | 'ai-assistant'

export interface WidgetLayout {
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  maxW?: number;
  maxH?: number;
}

export interface DashboardWidget {
  id: string;
  type: WidgetType;
  config: Record<string, unknown>;
  layout: WidgetLayout;
}

export interface WidgetRegistryEntry {
  component: React.ComponentType<{ config: Record<string, unknown> }>;
  label: string;
  description: string;
  defaultLayout: WidgetLayout;
  defaultConfig: Record<string, unknown>;
  needsAsset: boolean;
}

// Graphs we have already worked/designed prior

export const DEFAULT_WIDGETS: DashboardWidget[] = [
  {
    id: 'chart-spy',
    type: 'line-chart',
    config: { symbol: 'SPY', marketType: 'stock' },
    layout: { x: 0, y: 0, w: 8, h: 4, minW: 4, minH: 3, maxH: 6 },
  },
  {
    id: 'chart-aapl',
    type: 'line-chart',
    config: { symbol: 'AAPL', marketType: 'stock' },
    layout: { x: 8, y: 0, w: 4, h: 4, minW: 4, minH: 3, maxH: 6 },
  },
  {    
    id: 'chart-bitcoin',
    type: 'price-card',
    config: { symbol: 'bitcoin', marketType: 'crypto' },
    layout: { x: 8, y: 4, w: 4, h: 2, minW: 3, minH: 2, maxH: 2 },
  },
  {    
    id: 'portfolio-summary',
    type: 'portfolio-summary',
    config: {},
    layout: { x: 0, y: 6, w: 4, h: 4, minW: 3, minH: 3 }
  },
  {
    id: 'learning-lab',
    type: 'learn-module',
    config: {},
    layout: { x: 4, y: 6, w: 4, h: 4, minW: 3, minH: 3 }
  },
  {
    id: 'approved-reading',
    type: 'approved-reading',
    config: {},
    layout: { x: 8, y: 6, w: 4, h: 4, minW: 3, minH: 3 }
  }
];
