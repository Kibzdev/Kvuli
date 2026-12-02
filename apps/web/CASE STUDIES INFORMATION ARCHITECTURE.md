# Kvuli Case Study (Work) — Information Architecture

**For: Claude Code, scaffolding the `/work` admin module in `apps/admin-web` and its public rendering in `apps/public-site`**
**Companion docs:** `kvuli-admin-dashboard-architecture.html` (§03 entities, §04 taxonomy insights, §09 stack incl. TipTap, §10 API surface), `kvuli-admin-dashboard-ia.md` (module 8 — this is its detailed drill-down), `kvuli-services-ia.md`, `kvuli-verticals-stack-ia.md`, `kvuli-categories-ia.md`, `kvuli-feature-matrix-ia.md` (the four taxonomies this module attaches to, doesn't own), `kvuli-work-case-study-sample.html` (the rendered public output this architecture produces), `kvuli-case-study-entry-form.html` (the earlier sample admin form — superseded in part by §3 below)

This is the module with the most cross-cutting dependencies in the system: a case study is the one entity that references all four taxonomies (category, services, technologies, features) plus owns its own media gallery and, as of this revision, structured rich-text content. This doc is the canonical reference for all of it.

---

## 0. What this module is, and what it deliberately doesn't own

A case study is **proof** — the record that turns "we can build a Booking platform with real-time sync" into "here's the one we built, here's what it looked like, here's what it included." It attaches to four separate taxonomies but owns none of them:

| Attaches to | Via | Owned by |
|---|---|---|
| `project_categories` | Direct FK, optional, **at most one** | `kvuli-categories-ia.md` |
| `services` | `case_study_services` join, many | `kvuli-services-ia.md` |
| `tech_stack_items` | `case_study_technologies` join, many | `kvuli-verticals-stack-ia.md` |
| `features` | `case_study_features` join, many — or a custom one-off | `kvuli-feature-matrix-ia.md` |

**Build-order consequence:** this module cannot be meaningfully built or seeded before all four of the above exist with real data. A case study created before `services` or `tech_stack_items` have real rows just gets custom/unlinked tags everywhere, defeating the filtering this whole design exists for.

---

## 1. Entities this module owns

| Table | Fields |
|---|---|
| `case_studies` | `id`, `slug`, `project_name`, `client_name`, `summary`, `problem_content` (jsonb), `build_content` (jsonb), `outcome_content` (jsonb), `cover_image_url`, `category_id` (fk, nullable), `sort_order`, `status` |
| `case_study_images` | `id`, `case_study_id` (fk), `image_url`, `alt_text`, `sort_order` |
| `case_study_services` | `case_study_id` (fk), `service_id` (fk) |
| `case_study_technologies` | `case_study_id` (fk), `tech_stack_item_id` (fk) |
| `case_study_features` | `id`, `case_study_id` (fk), `feature_id` (fk, nullable), `custom_name` (nullable), `description_override` (nullable), `is_headline` (bool), `sort_order` — shared ownership with `kvuli-feature-matrix-ia.md`, see that doc for the full editing workflow |

---

## 2. Admin routes

```
apps/admin-web/app/(dashboard)/
  work/
    page.tsx
    [id]/page.tsx
```

### `/work`
- **Purpose:** list all case studies, status, quick view of linked category.
- **API:** `GET /api/admin/case-studies`
- **Components:** `<CaseStudyListTable>`
- **Role:** editor+

### `/work/[id]`
- **Purpose:** the full authoring surface — everything in §1 in one screen, organized into clear sub-sections rather than one long form.
- **Role:** editor+

**Field groups on this page, in the order they should appear:**

1. **Project details** — `project_name`, `client_name`, `slug` (auto-generated, editable), `summary` (plain text, card blurb — deliberately not rich text, it needs to stay short and unformatted for consistent card rendering)
2. **Narrative** — see §3, the rich-text section, in full detail below
3. **Cover image** — `<ImageUploader>`, single image
4. **Mockup gallery** — `<MockupGallery>`, multi-image, reorderable, per-image alt text
5. **Category** — `<CategoryLinkPicker>`, optional, single-select
6. **Services** — `<ServiceTagPicker>`, multi-select against `services`
7. **Technologies** — `<TechStackPicker>`, multi-select against `tech_stack_items`
8. **Features** — `<FeatureListEditor>`, search-first against the `features` library with custom fallback and `is_headline` toggle (full behavior in `kvuli-feature-matrix-ia.md` §3)
9. **Publish** — draft/published toggle

---

## 3. The rich-text narrative section — full specification

This is the part of the module that changed most recently and needs the most precision, since it replaced a single free-text field with a structured design.

### Why three fields, not one

`problem_content`, `build_content`, and `outcome_content` are separate columns, each rendered under a **fixed, non-editable template heading** ("The Challenge" / "The Build" / "The Outcome"). This guarantees every case study has the same three-part structure without relying on editors to type consistent headers themselves. See the architecture doc §04 for the full reasoning.

### The editor component

`<RichTextEditor>` — one shared component, three instances on this page (and reused as a single instance on `/blog/[id]`). Built on **TipTap**, configured with a deliberately narrow extension set:

| Allowed | Not allowed |
|---|---|
| Headings — H3 and H4 only | H1, H2 (reserved for page template) |
| Bold, italic | Font color, font family, font size |
| Bullet list, ordered list | Tables |
| Links | Images embedded inline (mockups go through `<MockupGallery>` instead, not inline in narrative text) |

**Why H3/H4 only, not H1/H2:** the page's own template already renders "The Challenge" as the section's visual heading level. An editor-inserted heading inside the content is a *sub*-heading within that section (e.g., a complex Build section might add "Backend" and "Frontend" as H3s) — it should never compete with or duplicate the section-level heading hierarchy.

**Why no inline images:** keeps the mockup gallery as the single source of visual assets for a case study, rather than two places (`case_study_images` and ad-hoc images buried in rich text) that could hold overlapping or redundant screenshots.

### Storage format

Each field stores a **TipTap/ProseMirror JSON document** in a `jsonb` column — not an HTML string. Concretely:

- **On save:** `editor.getJSON()` → sent to the API → stored as-is in the `jsonb` column. No sanitization step is needed, because the stored value is structured data, never raw markup that could carry injected scripts.
- **On load (editing):** the same JSON loads directly back into a `<RichTextEditor>` instance — no parsing or reconstruction needed, unlike round-tripping through HTML.
- **On public render:** the JSON is passed through a small node-to-React renderer (a switch over TipTap's node types — `heading`, `paragraph`, `bulletList`, `orderedList`, `listItem`, `bold`/`italic` marks, `link`) that maps each node to a Kvuli-styled React element. This is a render-time concern only — it never touches the database.

**Do not** use `dangerouslySetInnerHTML` anywhere in this pipeline. There is no HTML in the stored data at any point, so there's nothing to inject and nothing to sanitize — the safety property comes from the data format choice, not from a sanitization step someone has to remember to run.

### What this looks like rendered

See `kvuli-work-case-study-sample.html`'s "The Challenge / The Build / The Outcome" three-column section for the target visual output. That sample currently shows plain paragraphs; once this architecture is built, those same three blocks can contain sub-headings and bullet lists within each column, still under the same fixed titles.

---

## 4. Public routes (recap — full detail in `kvuli-admin-dashboard-ia.md` and the architecture doc §11)

| Route | Reads |
|---|---|
| `/work` | `case_studies` (published), `case_study_features` where `is_headline = true` for grid teasers |
| `/work/[slug]` | Everything in §1 — full narrative (rendered via §3's pipeline), gallery, category badge, service/tech chips, grouped feature checklist |
| `/work?service=`, `?tech=`, `?feature=` | Single-filter views, each cacheable, each with its own SEO metadata source |
| `/work?features=a,b,c` | Match-score comparison — not cached, see `kvuli-feature-matrix-ia.md` §5 |

---

## 5. RBAC

Editor and Admin can write; Sales cannot see this module (not rendered, not just hidden) — same pattern as every other content module in this doc set.

---

## 6. Build order

1. Categories, Services, Verticals & Stack, and Features modules must exist with real seeded data first (§0).
2. `<RichTextEditor>` should be built once, in `packages/ui`, before either this module or Blog needs it — do not let Work build its own copy and Blog build another.
3. The node-to-React renderer (§3) is a separate small utility from the editor itself — it's needed wherever case study or blog content is rendered publicly, so it belongs in a shared location (e.g. `packages/ui`'s rendering utilities), not duplicated per app.
