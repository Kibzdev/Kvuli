# Kvuli Categories — Information Architecture

**For: Claude Code, scaffolding the `categories` module in `apps/admin-web` and its public rendering in `apps/public-site`**
**Companion docs:** `kvuli-admin-dashboard-architecture.html` (§03 entities incl. `project_categories`/`category_tags`/`category_components`, §04 taxonomy, §05 feature matrix, §10 API surface), `kvuli-admin-dashboard-ia.md` (full admin route spec — this file is the detailed drill-down of that doc's module 2), `kvuli-services-ia.md`, `kvuli-verticals-stack-ia.md` (the two adjacent taxonomies this module is not), `kvuli-admin-dashboard-backlog.html` (Sprint 2)

This doc covers the highest-leverage single module in the admin panel: the 4 build-pattern archetypes Kvuli sells against.

---

## 0. What this taxonomy is, and what it isn't

`project_categories` answers "what kind of platform architecture do you build?" — Marketplace/Directory, Booking & Transaction, Builder/Multi-Tenant, AI Services. It's the internal sales-qualification taxonomy, elicited from real client briefs, not a marketing category list.

**Do not conflate this with the two adjacent taxonomies:**

| Taxonomy | Answers | Case study relationship |
|---|---|---|
| `project_categories` (this module) | "What build pattern?" | One optional FK — a case study links to at most **one** category |
| `services` (see `kvuli-services-ia.md`) | "What discipline?" | Many, via `case_study_services` |
| `tech_stack_items` (see `kvuli-verticals-stack-ia.md`) | "What tools?" | Many, via `case_study_technologies` |

Categories is the odd one out — a strict 1:1 relationship, not a join table. If a future story asks to let a case study link to multiple categories, that's a schema change (new join table), not a UI change — flag it rather than working around it with multi-select on the existing FK.

---

## 1. Entities this module owns

| Table | Owned here | Key fields |
|---|---|---|
| `project_categories` | Yes, fully | `id`, `slug`, `name`, `icon`, `cover_image_url`, `brief_source`, `description`, `complexity`, `deliverable_tier`, `billing_model`, `is_cross_cutting`, `sort_order`, `status` |
| `category_tags` | Yes, fully | `id`, `category_id` (fk), `label`, `color`, `sort_order` |
| `category_components` | Yes, fully | `id`, `category_id` (fk), `group` (enum: core / deliverable / stack), `label`, `sort_order` |

There are always exactly 4 `project_categories` rows (A/B/C/D) — this module edits them, it does not add or delete rows in normal operation. If a 5th archetype is ever needed, that's a deliberate content decision made with the Founders, not a routine admin action — the UI should support add/delete but the workflow should not treat 4 as incidental.

---

## 2. Admin routes

```
apps/admin-web/app/(dashboard)/
  categories/
    page.tsx
    [id]/page.tsx
    [id]/deliverables/page.tsx
```

### `/categories`
- **Purpose:** list the 4 categories with status badges.
- **API:** `GET /api/admin/categories` (includes drafts)
- **Entity:** `project_categories`
- **Components:** `<CategoryListTable>`, `<StatusBadge>`
- **States:** loading, empty (should never realistically occur — seed guarantees 4), error
- **Role:** editor+

### `/categories/[id]`
- **Purpose:** the full edit surface — fields, tags, the 3 component groups, cover image, live preview, publish toggle.
- **API:** `GET/PATCH /api/admin/categories/:id`, ImageKit upload for `cover_image_url`
- **Entity:** `project_categories`, `category_tags`, `category_components`
- **Components:**
  - `<CategoryForm>` — name, icon, description, complexity, deliverable_tier, billing_model
  - `<TagEditor>` — add/reorder/remove `category_tags`, drag-to-reorder
  - `<ComponentGroupEditor>` — 3 tabs (core components / Kvuli deliverables / tech stack defaults) over `category_components`
  - `<ImageUploader>` — cover image, same shared component used across Work/Services
  - `<LivePreviewPane>` — renders the **same** `<CategoryCard>` component the public site uses, imported directly from `packages/ui`, not a separate preview implementation
  - Publish toggle (draft/published)
- **States:** loading, unsaved-changes guard on nav-away, save success/error, publish confirmation, image upload progress
- **Role:** editor+

### `/categories/[id]/deliverables`
- **Purpose:** attach/detach `deliverables` (the 12 KVULI-PB-### SKUs) to this category via the join table.
- **API:** `GET /api/admin/categories/:id/deliverables`, `POST/DELETE /api/admin/category-deliverables`
- **Entity:** `category_deliverables` (join), `deliverables`
- **Components:** `<AttachedList>`, `<DeliverablePicker>` (searchable modal)
- **States:** loading, empty (no deliverables attached yet), error
- **Role:** editor+

**Do not** build deliverable *editing* (name, description, accent color) from this route — that belongs to the Deliverables module. This route only manages the attachment, same separation-of-concerns rule as Services' read-only linked-case-studies list.

---

## 3. The live-preview rule

`<LivePreviewPane>` on `/categories/[id]` must import `<CategoryCard>` from `packages/ui` — the identical component `/services` renders publicly. This is deliberate: an editor's preview and a lead's actual view are the same code path, so there is no second implementation that can silently drift from production. If a future change to the public card's layout doesn't automatically show up in the admin preview, that's a bug, not a missing feature.

---

## 4. Public rendering (read-only from this module's perspective)

| Public location | Reads | Purpose |
|---|---|---|
| `/services` "what we build" section | `project_categories` (all published, sorted) | The 4-card build-pattern pitch |
| `/matrix` data, rendered wherever the comparison grid appears | `feature_matrix`, keyed to these 4 categories | Feature-by-category comparison — meaningless without these rows existing first |
| `/work/[slug]` (optional) | `project_categories` via `case_studies.category_id` | Category badge on a case study, when linked |

This module doesn't build the Feature Matrix editor (`/matrix` — a separate module) — it only owns the 4 rows the matrix's columns are keyed to. Renaming a category here does not require touching `/matrix`; the matrix reads the category name live.

---

## 5. Build order

1. Seed the 4 categories first (Sprint 1) — every other category-dependent module (Feature Matrix, category-linked deliverables, category-linked case studies, category-linked services) assumes these 4 rows already exist with stable slugs.
2. This module (Sprint 2) before the Feature Matrix editor, since the matrix's 4 columns are these categories' names — build the category list before building the grid that labels its columns from it.
3. `<CategoryCard>` (in `packages/ui`) must exist before `<LivePreviewPane>` can be built — don't stub the preview with a placeholder component and swap it later; build the real shared card first.

---

## 6. RBAC

Editor and Admin can write; Sales cannot see this module (not rendered, not just hidden) but the API still returns category data to the public site regardless of admin session, since `/services` is a public, unauthenticated page. Matches the pattern in `kvuli-admin-dashboard-ia.md` §3.
