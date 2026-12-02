# Kvuli Verticals & Stack — Information Architecture

**For: Claude Code, scaffolding the `verticals-stack` module in `apps/admin-web`**
**Companion docs:** `kvuli-admin-dashboard-architecture.html` (§03 entities incl. `verticals`/`tech_stack_items`, §09 technical architecture, §10 API surface), `kvuli-admin-dashboard-ia.md` (full admin route spec — this file is the detailed drill-down of that doc's module 5), `kvuli-services-ia.md` (the module that depends on this one), `kvuli-admin-dashboard-backlog.html` (Sprint 3)

This doc covers one route with two unrelated-but-co-located tabs: industries served, and the technology registry. They share a page because both are small, mostly-static reference lists — not because they're related to each other.

---

## 0. Why these two live on one route

Neither list is large or complex enough to earn its own top-level nav item (8 verticals, ~20–25 tech items). Splitting them into two routes would add two sidebar entries for two screens an editor visits rarely and briefly. One route, one `<TabbedPanel>`, two independent tabs — no shared state between them beyond the page shell.

**Do not treat this as one entity.** `verticals` and `tech_stack_items` have no foreign key relationship to each other. They're co-located for editor convenience only.

---

## 1. Entities this module owns

| Table | Owned here | Key fields |
|---|---|---|
| `verticals` | Yes, fully | `id`, `icon`, `name`, `examples` |
| `tech_stack_items` | Yes, fully | `id`, `layer`, `name`, `slug`, `seo_title`, `is_addon` |

Neither table has a status/draft field — both are always live once saved. There's no publish step here, unlike Categories or Work.

---

## 2. Route

```
apps/admin-web/app/(dashboard)/
  verticals-stack/
    page.tsx
```

One file, two tabs — do not split into `/verticals` and `/stack` as separate routes.

### `/verticals-stack` — Tab 1: Verticals
- **Purpose:** manage the 8 industry cards shown on the public site as a trust signal ("we've built for hospitality before").
- **API:** `GET/POST/PATCH/DELETE /api/admin/verticals`
- **Entity:** `verticals`
- **Components:** `<VerticalCardEditor>` — icon (emoji or ImageKit URL, per the field's type), name, examples (free text, e.g. "hotels, villas, tour operators")
- **States:** loading, empty (unlikely — seed provides 8), save success/error
- **Role:** editor+

### `/verticals-stack` — Tab 2: Tech Stack
- **Purpose:** manage the technology registry — the single source of truth reused by the Work and Services modules.
- **API:** `GET/POST/PATCH/DELETE /api/admin/tech-stack-items`
- **Entity:** `tech_stack_items`
- **Components:** `<StackChipEditor>` — grouped by `layer` (7 groups: frontend, backend, data, realtime-payments, maps-storage, deploy, ai), each chip editable inline: name, slug (auto-generated from name, editable), seo_title, `is_addon` toggle
- **States:** loading, save success/error, **validation error blocking save if `slug` is empty** (see §4 — this is load-bearing for two other modules)
- **Role:** editor+

---

## 3. Public rendering (read-only from this module's perspective)

| Public location | Reads | Purpose |
|---|---|---|
| `/services` "what we build" section | `tech_stack_items` (all, grouped by layer) | The general "how we build" chip list |
| `/services/[slug]` | `tech_stack_items` via `service_technologies` | Which tech delivers this specific service |
| `/work/[slug]` | `tech_stack_items` via `case_study_technologies` | Which tech built this specific project |
| `/work?tech=:slug` | `tech_stack_items.seo_title` | SEO-titled filtered view (e.g. "Next.js Developers") |
| Anywhere verticals show up (e.g. `/about` or `/services`) | `verticals` (all) | Industry trust signal |

This module doesn't build any of those public views — it only owns the data they read.

---

## 4. Why `slug` is a hard requirement, not optional

`tech_stack_items.slug` is what `/work?tech=nextjs` matches against, and `seo_title` is what populates that page's `<title>` tag. If a tech item is saved without a slug, it becomes untaggable from the Work and Services modules and unreachable via the SEO filter. The admin form must block save on an empty slug — this is not a soft warning.

`verticals` has no equivalent requirement — it's display-only, never filtered or linked against.

---

## 5. Build order — this module is a dependency, not a leaf

Unlike most content modules, this one has to be substantially correct **before** two other modules can be built against it:

1. **Work module** (`/work/[id]`'s `<TechStackPicker>`) — reads `tech_stack_items` to tag case studies via `case_study_technologies`
2. **Services Directory** (`/services/[id]`'s `<TechStackPicker>`) — reads the same list to tag services via `service_technologies`

Both modules reuse the *same* `<TechStackPicker>` component against the *same* table — do not let either module build its own copy of the stack list. If Work or Services needs a technology that doesn't exist yet in this registry, the fix is adding it here, not creating a local override.

**Practical sequencing implication:** seed `tech_stack_items` with real slugs before Sprint 4 (Work) or the Services module starts, per the backlog's Sprint 3 exit criteria. A late or incomplete stack list blocks two downstream modules, not just this one.

---

## 6. RBAC

Editor and Admin can write; Sales cannot see this module (not rendered, not just hidden), matching every other content module in `kvuli-admin-dashboard-ia.md` §3.
