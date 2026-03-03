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
import type { DashboardWidget } from '../../types/dashboard'

/** Convert our DashboardWidget[] → LayoutItem[] for react-grid-layout */
function toGridLayout(widgets: DashboardWidget[]): LayoutItem[] {
  return widgets.map((w) => ({
    i: w.id,
    ...w.layout,
  }))
}

function DashboardGrid() {
  const { width, containerRef } = useContainerWidth()

  const [editMode, setEditMode] = useState(false)
  const [widgets] = useState<DashboardWidget[]>(DEFAULT_WIDGETS)
  const [gridLayout, setGridLayout] = useState<LayoutItem[]>(() => toGridLayout(DEFAULT_WIDGETS))

  const handleLayoutChange = useCallback((newLayout: readonly LayoutItem[]) => {
    setGridLayout([...newLayout])
  }, [])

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
        compactor={editMode ? undefined : undefined}
        onLayoutChange={handleLayoutChange}
      >
        {widgets.map((w) => (
          <div
            key={w.id}
            className="rounded-xl border border-border bg-surface flex items-center justify-center"
          >
            <span className="text-sm text-muted">
              {w.type === 'line-chart' ? ` ${(w.config.symbol as string).toUpperCase()}` : w.type}
            </span>
          </div>
        ))}
      </Responsive>}
    </div>
  )
}

export default DashboardGrid
