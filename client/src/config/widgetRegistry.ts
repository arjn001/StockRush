import LineChartWidget from '../components/dashboard/widgets/LineChartWidget'
import PriceCardWidget from '../components/dashboard/widgets/PriceCardWidget'
import { PortfolioSummaryWidget } from '../components/dashboard/widgets/PortfolioSummaryWidget'
import LearnModuleWidget from '../components/dashboard/widgets/LearnModuleWidget'
import ApprovedReadingWidget from '../components/dashboard/widgets/ApprovedReadingWidget'
import type { WidgetType, WidgetRegistryEntry } from '../types/dashboard'

export const WIDGET_REGISTRY: Partial<Record<WidgetType, WidgetRegistryEntry>> = {
  'line-chart': {
    component: LineChartWidget,
    label: 'Line Chart',
    description: 'An interactive historical price chart with timeframes.',
    defaultLayout: { x: 0, y: Infinity, w: 8, h: 4, minW: 4, minH: 3, maxH: 6 },
    defaultConfig: {},
    needsAsset: true,
  },
  'price-card': {
    component: PriceCardWidget,
    label: 'Price Card',
    description: 'A compact card displaying the current price and 24h change.',
    defaultLayout: { x: 0, y: Infinity, w: 4, h: 2, minW: 3, minH: 2, maxH: 2 },
    defaultConfig: {},
    needsAsset: true,
  },
  'portfolio-summary': {
    component: PortfolioSummaryWidget,
    label: 'Portfolio Summary',
    description: 'An overview of your portfolio value, P&L, and cash balance.',
    defaultLayout: { x: 0, y: Infinity, w: 4, h: 4, minW: 3, minH: 3, maxH: 6 },
    defaultConfig: {},
    needsAsset: false,
  },
  'learn-module': {
    component: LearnModuleWidget,
    label: 'Learning Lab',
    description: 'A dashboard entry point into the current lesson path and learning panel.',
    defaultLayout: { x: 0, y: Infinity, w: 4, h: 4, minW: 3, minH: 3, maxH: 6 },
    defaultConfig: {},
    needsAsset: false,
  },
  'approved-reading': {
    component: ApprovedReadingWidget,
    label: 'Approved Reading',
    description: 'A compact feed of moderator-approved educational market articles.',
    defaultLayout: { x: 0, y: Infinity, w: 4, h: 4, minW: 3, minH: 3, maxH: 6 },
    defaultConfig: {},
    needsAsset: false,
  },
}

/** Widget types available for adding via the modal (excludes future/placeholder types) */
export const ADDABLE_WIDGET_TYPES = Object.entries(WIDGET_REGISTRY) as [WidgetType, WidgetRegistryEntry][]
