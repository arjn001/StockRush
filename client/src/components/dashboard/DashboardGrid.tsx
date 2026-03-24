/**
 * DashboardGrid — Draggable / resizable widget grid.
 *
 * Owns the layout state and edit-mode toggle. The parent page just
 * renders <DashboardGrid /> without worrying about grid internals.
 */

import { useState, useCallback } from 'react'
import { Responsive, useContainerWidth } from 'react-grid-layout'
import type { LayoutItem } from 'react-grid-layout'
import { DEFAULT_WIDGETS } from '../../types/dashboard'
import type { DashboardWidget, WidgetType } from '../../types/dashboard'
import LineChartWidget from './widgets/LineChartWidget'
import PriceCardWidget from './widgets/PriceCardWidget'
import AddWidgetModal from './modals/AddWidgetModal'
import { PortfolioSummaryWidget } from './widgets/PortfolioSummaryWidget';
import LearnModuleWidget from './widgets/LearnModuleWidget';
import ApprovedReadingWidget from './widgets/ApprovedReadingWidget';

/** Convert our DashboardWidget[] → LayoutItem[] for react-grid-layout */
function toGridLayout(widgets: DashboardWidget[]): LayoutItem[] {
  return widgets.map((w) => ({
    i: w.id,
    ...w.layout,
  }))
}

/** Resolve a DashboardWidget to the correct React component */
function renderWidget(widget: DashboardWidget) {
  switch (widget.type) {
    case 'line-chart':
      return <LineChartWidget config={widget.config} />
    case 'price-card':
      return <PriceCardWidget config={widget.config} />
    case 'portfolio-summary':
      return <PortfolioSummaryWidget config={widget.config} />
    case 'learn-module':
      return <LearnModuleWidget config={widget.config} />
    case 'approved-reading':
      return <ApprovedReadingWidget config={widget.config} />
    default:
      return (
        <div className="w-full h-full flex items-center justify-center">
          <span className="text-sm text-muted">{widget.type}</span>
        </div>
      )
  }
}

function DashboardGrid() {
  const { width, containerRef } = useContainerWidth()

  const [editMode, setEditMode] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [widgets, setWidgets] = useState<DashboardWidget[]>(DEFAULT_WIDGETS) 
  const [gridLayout, setGridLayout] = useState<LayoutItem[]>(() => toGridLayout(DEFAULT_WIDGETS))

  const handleLayoutChange = useCallback((newLayout: readonly LayoutItem[]) => {
    setGridLayout([...newLayout])
  }, [])

  const handleRemoveWidget = (id: string) => {
    setWidgets((prev) => prev.filter((w) => w.id !== id))
    setGridLayout((prev) => prev.filter((l) => l.i !== id))
  }

  const handleAddWidget = (type: WidgetType, config: Record<string, unknown>) => {
    const id = `${type}-${Date.now()}`
    
    // Default config constraints based on type
    const layout = type === 'price-card'
      ? { x: 0, y: Infinity, w: 4, h: 2, minW: 3, minH: 2, maxH: 2 }
      : type === 'learn-module' || type === 'portfolio-summary' || type === 'approved-reading'
        ? { x: 0, y: Infinity, w: 4, h: 4, minW: 3, minH: 3, maxH: 6 }
        : { x: 0, y: Infinity, w: 8, h: 4, minW: 4, minH: 3, maxH: 6 }

    const newWidget: DashboardWidget = { id, type, config, layout }
    
    setWidgets((prev) => [...prev, newWidget])
    setGridLayout((prev) => [...prev, { i: id, ...layout }])
    
    setIsModalOpen(false)
    setEditMode(true) // Automatically open edit mode to let user place the new widget
  }

  return (
    <div ref={containerRef}>
      {/* Edit-mode toolbar */}
      <div className="flex items-center justify-between mb-3">
        <div>
          {editMode && (
            <p className="text-xs text-muted">
              Drag to move widgets · Resize from the bottom-right corner
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {editMode && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 text-xs font-semibold rounded-lg transition-colors bg-blue/10 text-blue hover:bg-blue hover:text-white"
            >
              + Add Widget
            </button>
          )}
          <button
            onClick={() => setEditMode((prev) => !prev)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
              editMode
                ? 'bg-blue text-white'
                : 'bg-surface-alt text-muted hover:text-text'
            }`}
          >
            {editMode ? 'Done Editing' : 'Customize'}
          </button>
        </div>
      </div>

      {/* Grid */}
      {width > 0 && <Responsive
        className="layout"
        width={width}
        layouts={{ lg: gridLayout }}
        breakpoints={{ lg: 1024, md: 768, sm: 480, xs: 0 }}
        cols={{ lg: 12, md: 10, sm: 6, xs: 4 }}
        rowHeight={80}
        dragConfig={{ enabled: editMode }}
        resizeConfig={{ enabled: editMode }}
        onLayoutChange={handleLayoutChange}
      >
        {widgets.map((w) => (
          <div
            key={w.id}
            className="rounded-xl border border-border bg-surface overflow-hidden relative group"
          >
            {editMode && (
              <button
                onClick={() => handleRemoveWidget(w.id)}
                className="absolute top-2 right-2 z-50 h-6 w-6 rounded-full bg-peony text-white flex items-center justify-center opacity-80 hover:opacity-100 transition-opacity"
                title="Remove Widget"
              >
                ✕
              </button>
            )}
            {renderWidget(w)}
          </div>
        ))}
      </Responsive>}

      <AddWidgetModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onAdd={handleAddWidget} 
      />
    </div>
  )
}

export default DashboardGrid
