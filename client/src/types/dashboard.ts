export type WidgetType =
  | 'line-chart'
  | 'price-card'
  | 'quick-links'
  | 'placeholder';
// Future types: 'learn-module' | 'news-recap' | 'video-of-day' | 'ai-assistant'

export interface WidgetLayout {
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
}

export interface DashboardWidget {
  id: string;
  type: WidgetType;
  config: Record<string, unknown>;
  layout: WidgetLayout;
}

// Graphs we have already worked/designed prior

export const DEFAULT_WIDGETS: DashboardWidget[] = [
  {
    id: 'chart-spy',
    type: 'line-chart',
    config: { symbol: 'SPY', marketType: 'stock' },
    layout: { x: 0, y: 0, w: 8, h: 4, minW: 4, minH: 3 },
  },
  {
    id: 'chart-aapl',
    type: 'line-chart',
    config: { symbol: 'AAPL', marketType: 'stock' },
    layout: { x: 8, y: 0, w: 4, h: 4, minW: 4, minH: 3 },
  },
  {    
    id: 'chart-bitcoin',
    type: 'line-chart',
    config: { symbol: 'bitcoin', marketType: 'crypto' },
    layout: { x: 8, y: 0, w: 4, h: 4, minW: 4, minH: 3 },

  }
];
