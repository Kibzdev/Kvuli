# Kvuli Services Directory — Information Architecture

**For: Claude Code, scaffolding the `services` module in `apps/admin-web` and `apps/public-site`**
**Companion docs:** `kvuli-admin-dashboard-architecture.html` (§03 entities incl. `services`/`service_technologies`/`case_study_services`, §04 normalization insight, §06 module 7, §10 API surface, §11 preview), `kvuli-admin-dashboard-ia.md` (full admin route spec — this file is the detailed drill-down of that doc's module 7), `kvuli-admin-dashboard-backlog.html`

This doc covers one thing precisely: the Services Directory — a real content type, not a tag list — and every route, entity, and component it touches on both `admin-web` and `public-site`.

---

## 0. Why this exists as its own module

Before this, "services" were a flat tag list (`service_tags`) used only to label case studies. They're now a first-class directory: each service has a description, an icon, and its own detail page — and it's the thing a visitor actually searches for ("web development," "business analysis"), not an internal classification. Do not conflate this with `project_categories` (Marketplace/Booking/Builder/AI Services) — that's a separate, internal build-pattern taxonomy covered in the main IA doc. A case study can link to **one** category, **several** services, and **several** technologies.

---

## 1. Entities this module owns or touches

| Table | Owns / touches | Key fields |
|---|---|---|
| `services` | Owns | `id`, `slug`, `name`, `description`, `icon`, `seo_title`, `sort_order`, `status` |
| `service_technologies` | Owns (join) | `service_id` → `services`, `tech_stack_item_id` → `tech_stack_items` |
| `case_study_services` | Owns (join) | `case_study_id` → `case_studies`, `service_id` → `services` |
| `tech_stack_items` | Reads only | Already owned by the Verticals & Stack module — this module attaches to it, never edits it |
| `case_studies` | Reads only | Already owned by the Work module — this module reads which case studies link to a service, never edits the case study itself |

**Normalization note** (full reasoning in the architecture doc §04): `service_technologies` exists because a technology serves multiple services and a service uses multiple technologies — a genuine M:N. Never add a text/array tech field directly on `services`, and never create a second technology table scoped to services — both would desynchronize from `tech_stack_items`.

---

## 2. Admin routes

```
apps/admin-web/app/(dashboard)/
  services/
    page.tsx
    [id]/page.tsx
```

### `/services` (admin list)
- **Purpose:** list all directory entries with status.
- **API:** `GET /api/admin/services`
- **Entity:** `services`
- **Components:** `<ServiceListTable>` (name, icon, status, linked-case-study count)
- **States:** loading, empty (should be rare — seed provides the initial set), error
- **Role:** editor+

### `/services/[id]` (admin edit)
- **Purpose:** edit one service — name, slug, description, icon, seo_title, status, and which technologies typically deliver it.
- **API:** `GET/PATCH /api/admin/services/:id`, `POST/DELETE /api/admin/service-technologies`
- **Entity:** `services`, `tech_stack_items` via `service_technologies`
- **Components:**
  - `<ServiceForm>` — name, slug (auto-generated, editable), description, seo_title
  - `<ImageUploader>` — icon, reusing the same component from Categories/Work (single image, or leave as emoji picker if no upload — both are valid per the `icon` field's type: "emoji or ImageKit URL")
  - `<TechStackPicker>` — same shared component used on `/work/[id]`, multi-select against `tech_stack_items`
  - `<LinkedCaseStudiesList>` — read-only list of case studies currently tagged with this service (via `case_study_services`), each linking to `/work/[id]` — helps an editor see what's already "proof" for this service before writing the description
  - Status toggle (draft/published)
- **States:** loading, save success/error, publish confirmation, empty linked-case-studies state ("no projects tagged with this service yet")
- **Role:** editor+

**Do not** build a separate route for managing which case studies link to a service — that attachment happens from the Work module (`/work/[id]`'s `<ServiceTagPicker>`), not from here. This page's linked-case-studies list is read-only by design, to avoid two editing surfaces for the same join table.

---

## 3. Public routes

```
apps/public-site/app/
  services/
    page.tsx
    [slug]/page.tsx
```

### `/services`
- **Purpose:** the services directory grid — this is the primary content of the page now, not just static copy. A second, separate section on the same page still renders the 4 `project_categories` ("what we build") — see architecture doc §11 for both previews side by side. Hero/lead copy for this page still comes from `page_content_blocks` (Content & Pages module), only the directory grid itself comes from `services`.
- **API:** `GET /api/services` (published only)
- **Rendering:** each card — icon, name, short description, and a technology chip strip pulled from `service_technologies` — links to `/services/[slug]`
- **SEO:** static metadata for the page itself (from `page_content_blocks`), not per-service — that's handled per-service on the detail page and via the `/work?service=` filter

### `/services/[slug]`
- **Purpose:** single service detail — full description, related technologies, and the case studies that prove it.
- **API:** `GET /api/services/:slug` — returns the service plus its `service_technologies` (joined to `tech_stack_items`) and its linked case studies (joined via `case_study_services`)
- **Rendering:** description, technology chip list, a grid of linked case study cards (reusing the same case-study card component from `/work`)
- **SEO:** `generateMetadata` reads `services.seo_title` for the page `<title>` (e.g. "Web Development Services — Kvuli"). This is the crawlable landing page for a search like "web development agency," distinct from the query-param filter below.
- **Empty state:** if a published service has zero linked case studies yet, render the description and technologies without a broken/empty case-study grid section (omit the section entirely rather than showing "no results").

---

## 4. How this powers advanced search on `/work`

`/work` supports two independent, combinable filters:

| Query param | Source table | Example | Metadata source |
|---|---|---|---|
| `?service=:slug` | `services` | `/work?service=web-development` | `services.seo_title` |
| `?tech=:slug` | `tech_stack_items` | `/work?tech=nextjs` | `tech_stack_items.seo_title` |
| both | both, `AND`-combined | `/work?service=web-development&tech=nextjs` | Compose both titles, e.g. "Web Development Projects Built with Next.js — Kvuli" |

Both are server-rendered — `generateMetadata` on `/work` reads `searchParams`, not client-side filtering. This keeps the route count flat (no `/work/services/[slug]` or `/work/tech/[slug]` needed) while still giving each combination a distinct, crawlable, correctly-titled URL. Filter UI on `/work` itself is a set of chips/checkboxes for services and technologies — selecting one updates the URL query param, not local component state, so the filtered view is always a shareable/bookmarkable link.

---

## 5. API surface (recap — full table in the architecture doc §10)

```
GET  /api/services                       Public, cacheable — directory list
GET  /api/services/:slug                 Public, cacheable — detail + tech + linked case studies
GET  /api/case-studies?service=:slug     Public, cacheable — Work grid filtered
POST /api/admin/services                 Editor+ — create/update a service
POST /api/admin/service-technologies     Editor+ — attach/detach tech to a service
```

---

## 6. RBAC

Same as every other content module: Editor and Admin can write, Sales cannot see this module at all (not hidden — not rendered), matching the pattern in `kvuli-admin-dashboard-ia.md` §3.

---

## 7. Build order dependency

This module cannot be built before:
1. `tech_stack_items` exists with `slug`/`seo_title` populated (Sprint 3 in the backlog)
2. The Work module's `<TechStackPicker>` and `<ServiceTagPicker>` components exist, since this module reuses both rather than building new ones

If either isn't done yet, stop and flag it rather than building a duplicate picker component.
