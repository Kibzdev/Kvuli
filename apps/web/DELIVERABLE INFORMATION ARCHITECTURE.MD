# Kvuli Deliverables — Information Architecture

**For: Claude Code, scaffolding the `deliverables` module in `apps/admin-web` and its public rendering in `apps/public-site`**
**Companion docs:** `kvuli-admin-dashboard-architecture.html` (§03 entities incl. `deliverables`/`category_deliverables`), `kvuli-categories-ia.md` (owns `project_categories`, the only entity this module attaches to), `kvuli-services-ia.md`, `kvuli-verticals-stack-ia.md`, `kvuli-feature-matrix-ia.md` (the three adjacent taxonomies this module is not), `kvuli-admin-dashboard-ia.md` (full admin route spec)

This doc covers the smallest-scoped module in the set — one entity, one relationship, no public filter surface. Its simplicity is deliberate, not incomplete; don't add capabilities that would make it behave like Services or Features.

---

## 0. What this is, and the one relationship it has

A deliverable is a packaged, sellable unit of output — a line item that would appear in a scope-of-work document ("Admin Dashboard," "Payment Gateway Integration," "Multi-language Support"). It answers "what do we sell," not "what discipline do we offer" (Services), "what tools do we use" (Technologies), or "what did we actually build on a past project" (Features + Case Studies).

```
project_categories (1) ──< category_deliverables >── (many) deliverables
```

**This is the only relationship a deliverable has.** It does not attach to `case_studies`, `services`, or `tech_stack_items`. If a future request asks to link a deliverable to a case study or add it as a filter on `/work`, that's a scope change worth pushing back on — it would collapse the distinction this doc exists to preserve. See the architecture doc §04 for the full four-taxonomy comparison.

---

## 1. Entities this module owns

| Table | Owned here | Key fields |
|---|---|---|
| `deliverables` | Yes, fully | `id`, `code` (unique, `KVULI-PB-###` format), `name`, `description`, `accent` (enum: teal/lime/amber/rose), `icon_url` (optional, ImageKit URL) |
| `category_deliverables` | Shared ownership — see §3 | `category_id` (fk), `deliverable_id` (fk) |

No `status` (draft/published) field — a deliverable is either in the catalog or it isn't; there's no intermediate draft state the way there is for content like case studies or blog posts.

---

## 2. Admin routes

```
apps/admin-web/app/(dashboard)/
  deliverables/
    page.tsx
    [id]/page.tsx
```

### `/deliverables`
- **Purpose:** list the 12 SKUs, accent color visible at a glance for quick scanning.
- **API:** `GET /api/admin/deliverables`
- **Components:** `<DeliverableListTable>`, `<AccentColorSwatch>`
- **States:** loading, empty (unlikely — seed guarantees 12), error, duplicate-code validation error (`code` must be unique)
- **Role:** editor+

### `/deliverables/[id]`
- **Purpose:** edit one deliverable's own content — nothing about which categories use it.
- **API:** `GET/PATCH /api/admin/deliverables/:id`
- **Components:** `<DeliverableForm>` (code, name, description, accent picker), `<ImageUploader>` (optional icon)
- **States:** loading, save success/error
- **Role:** editor+

---

## 3. Where the category attachment actually happens — and where it doesn't

`category_deliverables` is edited from `/categories/[id]/deliverables` (owned by the Categories module — see `kvuli-categories-ia.md` §2), **not from this module.** This screen's job is limited to the deliverable's own fields.

This is the same separation-of-concerns rule used everywhere else in this doc set: Services' linked-case-studies list is read-only on the Services side, Testimonials' case-study picker is scoped and owned from the Clients side. Here it goes the other direction — the *attachment* is owned by Categories, and Deliverables never gets its own "which categories use this" editor. If `/deliverables/[id]` needs a read-only "used by: Category A, Category B" list for context, that's fine to add, but it should not be editable from here.

---

## 4. Public rendering

| Location | Reads | Notes |
|---|---|---|
| `/services`, inside each category card | `category_deliverables` joined to `deliverables` | The "Kvuli Deliverables" column of the three-group breakdown (core components / deliverables / tech stack defaults) — see `kvuli-categories-ia.md` §2's `<ComponentGroupEditor>` |

**That's the only public surface.** No dedicated `/deliverables` page, no `/work?deliverable=` filter, no `seo_title` field — unlike `services`, `tech_stack_items`, and `features`, deliverables were never meant to be search-discoverable. Someone doesn't search "payment gateway integration deliverable" the way they might search "Next.js developers." If a future need for that kind of discoverability comes up, that's a strong signal the request is actually describing a **Service** or a **Feature**, not a Deliverable — reclassify it into the right taxonomy rather than bolting search behavior onto this one.

---

## 5. RBAC

Editor and Admin can write; Sales cannot see this module (not rendered, not just hidden) — same pattern as every other content module in this doc set.

---

## 6. Build order

1. `deliverables` should be seeded with its 12 initial rows before the Categories module's `/categories/[id]/deliverables` attachment screen is built, since that screen needs real deliverables to pick from.
2. No other module depends on this one — it's a leaf in the dependency graph, unlike Verticals & Stack or the Features library, which other modules build against. Building it late relative to the four taxonomy modules doesn't block anything else.
