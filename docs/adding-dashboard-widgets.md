# Adding a Dashboard Widget

> **Audience:** StockRush front-end contributors  
> **Last updated:** March 2026

This guide walks you through every step required to add a new widget to the
draggable/resizable dashboard grid (`DashboardGrid`).

---

## Architecture at a Glance

```
types/dashboard.ts          — WidgetType union, DashboardWidget interface, DEFAULT_WIDGETS
components/dashboard/
  DashboardGrid.tsx          — Layout engine (react-grid-layout). Renders widgets.
  widgets/
    LineChartWidget.tsx       — Example: renders an AssetChart inside a grid cell
    <YourWidget>.tsx          — You add yours here
```

The grid owns **layout state** (position, size) and an **edit-mode toggle**.
Each widget is a plain React component that receives its config through props
and fills a `100 × 100 %` container.

---

## Step-by-step

### 1. Register the widget type

Open `client/src/types/dashboard.ts` and add your new type to the
`WidgetType` union:

```ts
export type WidgetType =
  | 'line-chart'
  | 'price-card'
  | 'quick-links'
  | 'placeholder'
  | 'your-new-type';       // ← add here
```

> Keep names lowercase-kebab-case so they read well in serialised layouts.

### 2. Create the widget component

Create a new file under `client/src/components/dashboard/widgets/`:

```
client/src/components/dashboard/widgets/YourWidget.tsx
```

**Rules every widget must follow:**

| Rule | Why |
|------|-----|
| Accept a **`config`** prop typed as `Record<string, unknown>` | The grid passes each widget's config object straight through. |
| Fill its container (`w-full h-full`) | The grid cell controls sizing — the widget should not set its own fixed width/height. |
| Handle loading / error states internally | The grid does not provide fallback UI. |
| Be self-contained | Fetch its own data, manage its own state. |

Minimal skeleton:

```tsx
// client/src/components/dashboard/widgets/YourWidget.tsx

interface YourWidgetProps {
  config: Record<string, unknown>;
}

function YourWidget({ config }: YourWidgetProps) {
  // Extract typed values from the generic config bag
  const someOption = config.someOption as string;

  return (
    <div className="w-full h-full p-3 flex flex-col">
      {/* widget content */}
    </div>
  );
}

export default YourWidget;
```

### 3. Register the component in the widget renderer

Open `client/src/components/dashboard/DashboardGrid.tsx` and add your widget
to the **`renderWidget`** switch (or lookup map):

```tsx
import YourWidget from './widgets/YourWidget';

function renderWidget(widget: DashboardWidget) {
  switch (widget.type) {
    case 'line-chart':
      return <LineChartWidget config={widget.config} />;
    case 'your-new-type':
      return <YourWidget config={widget.config} />;
    default:
      return <PlaceholderCell label={widget.type} />;
  }
}
```

### 4. Add a default instance (optional)

If the widget should appear out-of-the-box, add an entry to `DEFAULT_WIDGETS`
in `types/dashboard.ts`:

```ts
{
  id: 'your-widget-1',           // unique id (used as the grid item key)
  type: 'your-new-type',
  config: { someOption: 'value' },
  layout: {
    x: 0, y: 4,                  // grid column / row (0-based)
    w: 6, h: 3,                  // width in columns, height in rows
    minW: 3, minH: 2,            // minimum resize constraints
  },
},
```

**Layout tips:**

- The grid uses **12 columns** at the `lg` breakpoint.
- `rowHeight` is `80 px` — so `h: 3` ≈ 240 px tall.
- Set `minW` / `minH` to prevent the widget from being resized too small.
- `react-grid-layout` automatically reflows items when they collide, so you
  mainly just need to set the *starting* position.

### 5. Verify

1. Run `npm run dev` inside `client/`.
2. Navigate to the Dashboard (`/dashboard`).
3. Click **Customize** to enter edit mode.
4. Drag / resize your new widget to confirm constraints work.
5. Exit edit mode and verify the widget renders correctly at rest.

---

## Conventions

| Convention | Detail |
|---|---|
| **File location** | `components/dashboard/widgets/<Name>Widget.tsx` |
| **Naming** | PascalCase component, kebab-case `WidgetType` string |
| **Sizing** | Widget fills its cell — never set fixed outer dimensions |
| **Data fetching** | Use service functions from `services/marketService.ts` (or your own service) inside the widget |
| **Styles** | Use the project's Tailwind tokens (`text-text`, `bg-surface`, `border-border`, etc.) |
| **Config shape** | Document the expected keys in a JSDoc comment above the component |

---

## Existing Widgets Reference

| Type | Component | Config keys | Notes |
|------|-----------|-------------|-------|
| `line-chart` | `LineChartWidget` | `symbol` (string), `marketType` (`'stock' \| 'crypto'`) | Reuses `AssetChart` with auto-fetch |
| `price-card` | *(planned)* | `symbol`, `marketType` | — |
| `quick-links` | *(planned)* | `links[]` | — |
| `placeholder` | fallback | — | Shown when type is unrecognised |

---

## FAQ

**Q: Where is layout persisted?**  
A: Currently in component state (resets on refresh). Future work will save
layouts to the backend or localStorage to perserve user's dashboard setup.

**Q: Can I use a different chart library?**  
A: Yes — widgets are self-contained. Just keep the outer dimensions fluid.

**Q: How do I add a widget that the user can insert at runtime?**  
A: That requires extending `DashboardGrid` with an "Add Widget" UI and
mutating the `widgets` state array. The layout engine handles the rest.
