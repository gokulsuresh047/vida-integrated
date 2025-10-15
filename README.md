# MSK Wellbeing & Suggestions — Angular Frontend

A polished, responsive Angular app that delivers a real-world **suggestions** workflow (capture → triage → act → track) with a cohesive design system and a modern reactive data flow. To give it a production feel end-to-end, this project also includes a **.NET 8 API** that mirrors the frontend shapes to provide an authentic real world project.

---

## Highlights

* **Modern architecture** – Single reactive data layer; components are stateless (`OnPush`) and bind via `| async`. All writes go through a façade for predictable updates.
* **Design consistency** – Shared UI primitives (chips, KPI tiles) + tokenized spacing/radii/shadows for a unified look.
* **Responsive by default** – Fluid grids and `clamp()` spacing across mobile → desktop, single scroll region (no double scrollbars).
* **Production-style UX** – KPI deltas, animated status donut, high-priority spotlight, inline edits, bulk actions, saved views, and a commentable details drawer.

---

## What’s included (high level)

### Suggestions workspace (primary focus)

* **KPI strip with deltas** – submitted / in-progress / completed counts with week-over-week indicators.
* **Animated donut trend** – SVG donut for status mix (pending, in_progress, completed, dismissed, overdue) + inner completion %.
* **High-priority spotlight** – ranked list of employees with the most high-priority (pending/in-progress) items.
* **Search & filters** – text search (description + employee), status/type/priority filters, **advanced date ranges** (created/updated).
* **Saved views** – persist current filters to localStorage and restore later (compact, segmented UI).
* **Inline edits & bulk actions** – change status/priority in-table; bulk complete/dismiss with a floating toolbar.
* **Details drawer** – summary, history (created/updated/completed), notes, and comments.

### Assessments gallery (pre-produced content)

* Clean card grid and a compact “invite employees” dialog with live search & chips.

### Optional backend 

* A minimal **.NET 8** API with employees/suggestions/comments endpoints that **match the Angular DTOs** (string enums, ISO dates). When enabled via `environment.apiBase`, the UI switches from assets to live endpoints with no component changes.

---

## Architecture & data flow (frontend)

**`DataService (streams + persistence) → Suggestions Facade (derived state + actions) → Components (OnPush, async)`**

* **DataService** – emits employees/suggestions, persists comments & saved views, and can switch between assets and API via `environment.apiBase`.
* **Facade** – joins employees with suggestions, exposes KPIs/trend/high-priority/rows, and centralizes write actions.
* **Components** – render observables and emit intent; `trackBy` reduces re-renders.

---

## Getting started (Angular)

### Prerequisites

* Node 18+, npm 9+
* Angular CLI: `npm i -g @angular/cli`

### Clone & install

```bash
git clone https://github.com/gokulsuresh047/vida-integrated.git
cd vida-integrated
npm ci
```

### Run (mock data, no backend required)

```bash
ng serve
# open http://localhost:4200
```

---

## Folder highlights (frontend)

* `src/app/shared/` – shared components (KPI card, status chip) and Material re-exports.
* `src/app/features/suggestions/` – façade, trend chart, table, details drawer, advanced filters.
* `src/app/features/assessments/` – assessments grid + invite dialog.
* `src/assets/` – sample JSON used when the API is not enabled.

---

## Troubleshooting

* **Mixed content / CORS** – If the app is `https` and the API is `http`, align schemes (use `http` for both in dev) and ensure CORS allows `http://localhost:4200`.
* **Material styling** – Confirm the shared module re-exports the Material modules your feature uses.


