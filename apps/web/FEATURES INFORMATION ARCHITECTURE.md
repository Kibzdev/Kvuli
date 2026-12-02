# Kvuli Feature Library & Matrix — Information Architecture

**For: Claude Code, scaffolding the `features` library, the `/matrix` admin module, and the Work module's feature-list editor**
**Companion docs:** `kvuli-admin-dashboard-architecture.html` (§03 entities incl. `features`/`category_features`/`case_study_features`, §05 matrix rendering, §10 API surface), `kvuli-admin-dashboard-ia.md` (module 3 — Feature Matrix Editor), `kvuli-services-ia.md`, `kvuli-verticals-stack-ia.md`, `kvuli-categories-ia.md` (the three adjacent taxonomies this is not), `kvuli-work-case-study-sample.html` (the rendered public output this architecture produces)

This doc covers the one entity in the whole system explicitly designed to **grow without a schema change**: the feature library. It exists to answer a specific persona's question — "does anyone already build what I need?" — not just "what's included in each category."

---

## 0. What problem this solves, and what it replaced

The original design had one wide table (`feature_matrix`) with hardcoded `value_a/b/c/d` columns — adding a 5th category meant a migration, and a case study had no way to reference the same feature the matrix already named. That's fixed by splitting into three pieces: a canonical library, a join to categories (the comparison grid), and a join to case studies (the proof). See the architecture doc §04 for the full normalization reasoning — this doc is the operational drill-down, not a repeat of that argument.

**The scaling property that matters:** adding the 500th feature to the library is the same action as adding the 5th — one `features` row, plus however many `category_features` and `case_study_features` rows reference it. No column ever needs to be added to any table.

---

## 1. Entities this module owns

| Table | Owned here | Key fields |
|---|---|---|
| `features` | Yes, fully | `id`, `slug`, `name`, `group`, `description`, `seo_title`, `sort_order` |
| `category_features` | Yes, fully | `category_id` (fk), `feature_id` (fk), `value` (enum: core/optional/na) |
| `case_study_features` | Shared ownership with the Work module | `id`, `case_study_id` (fk), `feature_id` (fk, nullable), `custom_name` (nullable), `description_override` (nullable), `is_headline` (bool), `sort_order` |

**Decision, settled:** `features.seo_title` is included, for parity with `services` and `tech_stack_items`. `/work?feature=:slug` is a genuine SEO-capable landing page (e.g. targeting "real-time booking sync developer"), not an internal-only filter — it needs the same metadata mechanism the other two filters already have. Populate it at the same time as `slug` when a feature is created; treat it as required before a feature is used on any published case study, same enforcement pattern as `tech_stack_items.slug` in `kvuli-verticals-stack-ia.md` §4.

**`is_headline`, new in this revision:** lets an editor mark 3–4 features per case study as the ones that surface in the `/work` grid card teaser, independent of `sort_order` (which controls the full list's order on the detail page). Without this, the grid teaser would just show "first N by sort order," which isn't necessarily the most compelling subset.

---

## 2. Admin routes

```
apps/admin-web/app/(dashboard)/
  matrix/
    page.tsx
```

### `/matrix`
- **Purpose:** manage the feature library and the category comparison grid in one screen — visually still "one row, four cells" even though it's backed by three tables now.
- **API:** `GET /api/admin/features` (library + matrix values joined), `POST /api/admin/features` (creates a `features` row), `PATCH /api/admin/matrix/:id` (updates one `category_features` cell)
- **Entity:** `features`, `category_features`
- **Components:**
  - `<MatrixGrid>` — rows from `features`, 4 columns from `project_categories`, each cell a `<MatrixCellSelect>` (enum-only)
  - `<AddFeatureModal>` — name, group (existing group or type a new one — groups aren't a separate table, just a free-text field grouped client-side), optional default description, optional seo_title. On save: creates one `features` row, then creates 4 `category_features` rows defaulted to `n/a`, immediately editable in the grid.
- **States:** loading, per-cell save spinner (not full-page), new-feature-added confirmation, validation error if `slug`-worthy name collides with an existing feature (surface it as "did you mean [existing feature]?" rather than silently creating a near-duplicate)
- **Role:** editor+

**This module does not edit `category_features` values from the Work module, and does not edit `case_study_features` from here.** Same separation-of-concerns rule as every other module in this doc set.

---

## 3. The Work module's feature editor (shared ownership, specified here in detail)

`/work/[id]`'s `<FeatureListEditor>` (owned by the Work module, documented in `kvuli-admin-dashboard-ia.md`) is where `case_study_features` rows actually get created. Full behavior:

- **Search-first UX.** Typing into the row searches `features` by name. A match sets `feature_id`; the row can still take a `description_override` for project-specific phrasing.
- **Custom fallback, not custom-first.** Only after no library match is found does the UI offer "add as custom for this project only," setting `custom_name` and leaving `feature_id` null. This ordering is deliberate — see §4.
- **Promote-to-library action, decided:** any custom-name row shows a small "Add to library" affordance. Clicking it opens the same `<AddFeatureModal>` from `/matrix`, pre-filled with the custom name. On save, the new `features` row is created **and** this `case_study_features` row is automatically updated — `feature_id` set, `custom_name` cleared — so the promotion doesn't leave a duplicate behind.
- **Headline toggle.** Each row has an `is_headline` checkbox/star, capped at 4 selected per case study (soft cap enforced in the UI, not the schema) for the grid teaser.
- **Visual indicator, matching the public rendering.** A row with `feature_id` set shows a small filled dot (same visual language as `kvuli-work-case-study-sample.html`'s public rendering) so an editor can see at a glance which of a project's features are filterable and which aren't.

**No automatic duplicate detection is built in this version.** If three editors independently type "Automated Booking Confirmations" as a custom feature on three different case studies, nothing flags it — promotion is manual, editor-initiated. Treat automatic similarity detection (e.g. fuzzy-matching custom names against the library on save) as a future enhancement, not part of this scope — it adds real complexity (threshold tuning, false positives) for a problem that's rare while the library is still small.

---

## 4. Why search-first, not custom-first

Only library-linked features (`feature_id` set) participate in filtering and the requirements-comparison tool (§5). A `custom_name`-only feature is, by definition, unfilterable — there's no shared slug to match against. Defaulting the UI to search-first is what keeps the library useful instead of accumulating unlinked one-offs over time. This is a UX decision enforcing a data-quality outcome, not a hard constraint — an editor can still go custom-first if they actively choose to, it's just not the path of least resistance.

---

## 5. Public rendering and the requirements-comparison tool

| Public location | Reads | Behavior |
|---|---|---|
| `/services` comparison grid | `category_features` joined to `features` | Unchanged visual output from before the normalization — see architecture doc §05 |
| `/work/[slug]` feature checklist | `case_study_features`, grouped by `features.group` where `feature_id` is set, ungrouped/flat for custom entries | Grouped, ThemeForest-style layout — see `kvuli-work-case-study-sample.html` for the exact rendering, including the library-linked dot and legend |
| `/work` grid card teaser | `case_study_features` where `is_headline = true`, capped at 4 | Condensed preview before a visitor clicks into the full page |
| `/work?feature=:slug` | `features.seo_title` for metadata, `case_study_features.feature_id` for the filter | Single-feature filtered view, same pattern as `?service=` and `?tech=` |
| `/work?features=a,b,c` | Aggregate join across `case_study_features` per case study | **Match-score comparison tool** — a checklist UI (grouped the same way as the detail page) lets a visitor select several requirements at once; each case study card shows a match count ("4/5 of your requirements") and the grid sorts best-match-first |

**Caching note, carried over from the last review:** the single-`?feature=` filter is cacheable the same way as `?service=`/`?tech=` (fixed slug, fixed key). The multi-select `?features=a,b,c` match-score query is **not** — the combination space is too large to key a cache against sensibly. Build it as a live query, not behind the Upstash cache-aside pattern used elsewhere in the API surface.

---

## 6. API surface (recap — full table in the architecture doc §10)

```
GET   /api/feature-matrix                    Public, cacheable — category comparison grid
GET   /api/features                          Public, cacheable — full library, powers filter UI
GET   /api/case-studies?feature=:slug        Public, cacheable — single-feature filter
GET   /api/case-studies?features=a,b,c       Public, NOT cached — match-score comparison
POST  /api/admin/features                    Editor+ — create a library feature (+ 4 default category_features rows)
PATCH /api/admin/matrix/:id                  Editor+ — update one category_features cell
POST  /api/admin/case-studies/:id/features   Editor+ — add a feature row (library-linked or custom), reorder, remove
PATCH /api/admin/case-studies/:id/features/:featureRowId/promote   Editor+ — promote a custom row to a new library feature
```

---

## 7. Build order

1. `features` and `category_features` must exist before `/matrix` can render anything (Sprint 3 in the backlog, alongside `tech_stack_items`).
2. The Work module's `<FeatureListEditor>` depends on `/matrix`'s `<AddFeatureModal>` being built first, since the promote-to-library action reuses it — don't build a second modal for the same job.
3. The match-score comparison UI (`?features=a,b,c`) is the last piece to build in this chain — it depends on a meaningful number of case studies already having library-linked features, or the comparison tool will return mostly-empty results and look broken on launch. Treat it as a Sprint 7 (Launch) story, gated on Sprint 4/5 content actually existing.

---

## 8. RBAC

Editor and Admin can write; Sales cannot see `/matrix` (not rendered, not just hidden), matching every other content module. The Work module's feature editor follows the Work module's own RBAC, documented in `kvuli-admin-dashboard-ia.md` §3.
