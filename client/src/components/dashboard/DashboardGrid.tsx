/**
 * DashboardGrid — Draggable / resizable widget grid.
 *
 * Owns the layout state and edit-mode toggle. The parent page just
 * renders <DashboardGrid /> without worrying about grid internals.
 */

import { useState, useCallback, useEffect } from 'react'
import { Responsive, useContainerWidth } from 'react-grid-layout'
import type { LayoutItem } from 'react-grid-layout'
import type { DashboardWidget, WidgetType } from '../../types/dashboard'
import { WIDGET_REGISTRY } from '../../config/widgetRegistry'
import { useDashboardLayout } from '../../hooks/useDashboardLayout'
import AddWidgetModal from './modals/AddWidgetModal'

/** Convert our DashboardWidget[] → LayoutItem[] for react-grid-layout */
function toGridLayout(widgets: DashboardWidget[]): LayoutItem[] {
  return widgets.map((w) => ({
    i: w.id,
    ...w.layout,
  }))
}

/** Resolve a DashboardWidget to the correct React component via registry */
function renderWidget(widget: DashboardWidget) {
  const entry = WIDGET_REGISTRY[widget.type]
  if (!entry) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <span className="text-sm text-muted">{widget.type}</span>
      </div>
    )
  }
  const Component = entry.component
  return <Component config={widget.config} />
}

function DashboardGrid() {
  const { width, containerRef } = useContainerWidth()
  const { widgets, setWidgets, loading, saving, save, error } = useDashboardLayout()

  const [editMode, setEditMode] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [gridLayout, setGridLayout] = useState<LayoutItem[]>(() => toGridLayout(widgets))
  const [initialized, setInitialized] = useState(false)

  // Set gridLayout ONCE when the hook finishes loading saved data
  useEffect(() => {
    if (!loading && !initialized) {
      const newLayout = toGridLayout(widgets)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGridLayout(newLayout)
      setInitialized(true)
    }
    
  }, [loading, initialized, widgets])
  
  const handleLayoutChange = useCallback(
    (_currentLayout: readonly LayoutItem[], allLayouts: Partial<Record<string, readonly LayoutItem[]>>) => {
      const lg = allLayouts.lg
      if (lg) {
        setGridLayout((prev) => {
          // Merge: use lg layout positions, but preserve dimensions for items
          // that the lg breakpoint may have defaulted to 1x1
          const lgMap = new Map(lg.map((item) => [item.i, item]))
          const prevMap = new Map(prev.map((item) => [item.i, item]))

          const merged = lg.map((item) => {
            const prevItem = prevMap.get(item.i)
            // If lg gave us 1x1 but we had real dimensions, keep ours
            if (prevItem && item.w === 1 && item.h === 1 && (prevItem.w > 1 || prevItem.h > 1)) {
              return { ...item, w: prevItem.w, h: prevItem.h }
            }
            return item
          })

          // Include any items in prev not yet in lg (just added)
          for (const [id, item] of prevMap) {
            if (!lgMap.has(id)) {
              merged.push(item)
            }
          }

          return merged
        })
      }
    },
    []
  )

  const handleRemoveWidget = (id: string) => {
    setWidgets((prev) => prev.filter((w) => w.id !== id))
    setGridLayout((prev) => prev.filter((l) => l.i !== id))
  }

  const handleAddWidget = (type: WidgetType, config: Record<string, unknown>) => {
    const id = `${type}-${Date.now()}`
    const entry = WIDGET_REGISTRY[type]
    const layout = entry?.defaultLayout ?? { x: 0, y: 9999, w: 4, h: 4, minW: 3, minH: 3 }

    const newWidget: DashboardWidget = { id, type, config, layout }
    
    setWidgets((prev) => [...prev, newWidget])
    setGridLayout((prev) => [...prev, { i: id, ...layout }])
    
    setIsModalOpen(false)
    setEditMode(true) // Automatically open edit mode to let user place the new widget
  }

  /** Merge grid positions back into widgets and persist to server */
  const handleDoneEditing = useCallback(() => {
    const updatedWidgets = widgets.map((w) => {
      const item = gridLayout.find((l) => l.i === w.id)
      return item
        ? { ...w, layout: { ...w.layout, x: item.x, y: item.y, w: item.w, h: item.h } }
        : w
    })
    setWidgets(updatedWidgets)
    save(updatedWidgets)
    setEditMode(false)
  }, [widgets, gridLayout, setWidgets, save])

  if (loading || !initialized) {
    return (
      <div className="flex items-center justify-center py-20">
        <span className="text-sm text-muted">Loading dashboard...</span>
      </div>
    )
  }

  return (
    <div ref={containerRef}>
      {/* Edit-mode toolbar */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {editMode && (
            <p className="text-xs text-muted">
              Drag to move widgets · Resize from the bottom-right corner
            </p>
          )}
          {saving && (
            <span className="text-xs text-muted">Saving...</span>
          )}
          {error && (
            <span className="text-xs text-peony">{error}</span>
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
            onClick={editMode ? handleDoneEditing : () => setEditMode(true)}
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
