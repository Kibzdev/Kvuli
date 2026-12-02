# Kvuli Admin Dashboard — Information Architecture
**For: Claude Code, scaffolding `apps/admin-web`**
**Companion docs:** `kvuli-admin-dashboard-architecture.html` (system architecture, entities, API surface), `kvuli-admin-dashboard-backlog.html` (epics, sprints, acceptance criteria)

This doc is the routing/page/data contract for the admin app. Build against it directly — every route below maps 1:1 to a Next.js App Router file path, an API endpoint, and a role. Do not invent routes not listed here; if a sprint story needs one, add it here first.

---

## 0. Conventions

- **Router:** Next.js App Router, route groups by access level.
- **Auth boundary:** `(dashboard)/layout.tsx` is the single guarded layout. It reads the session (Upstash-backed, see architecture doc §09), redirects to `/login` if absent, and renders the sidebar nav filtered by role.
- **Data fetching:** Server Components call the NestJS API directly (server-to-server, same VPC/network) for initial render; client-side mutations go through `packages/ui`'s typed API client hitting the same REST routes.
- **RBAC is enforced twice:** once in the API (NestJS guard — authoritative), once in the UI (hide/disable — convenience only). Never rely on the UI check alone.
- **Role shorthand:** `all` = Admin/Editor/Sales · `editor+` = Editor or Admin · `sales+` = Sales or Admin · `admin` = Admin only.

```
apps/admin-web/app/
  (auth)/
    login/page.tsx
  (dashboard)/
    layout.tsx                          # guard + sidebar, wraps everything below
    dashboard/page.tsx
    categories/
      page.tsx
      [id]/page.tsx
      [id]/deliverables/page.tsx
    matrix/page.tsx
    deliverables/
      page.tsx
      [id]/page.tsx
    verticals-stack/page.tsx
    pages/page.tsx
    work/
      page.tsx
      [id]/page.tsx
    blog/
      page.tsx
      [id]/page.tsx
    careers/
      page.tsx
      [id]/page.tsx
    leads/
      page.tsx
      [id]/page.tsx
    users/page.tsx
    settings/page.tsx
```

---

## 1. Navigation model (sidebar)

Rendered by `(dashboard)/layout.tsx`, filtered per session role. Order matters — this is the literal top-to-bottom sidebar order.

| Section | Item | Route | Min. role |
|---|---|---|---|
| — | Dashboard | `/dashboard` | all |
| Content | Categories | `/categories` | editor+ |
| Content | Feature Matrix | `/matrix` | editor+ |
| Content | Deliverables | `/deliverables` | editor+ |
| Content | Verticals & Stack | `/verticals-stack` | editor+ |
| Content | Pages (Home/Services/About) | `/pages` | editor+ |
| Content | Work | `/work` | editor+ |
| Content | Blog | `/blog` | editor+ |
| Content | Careers | `/careers` | editor+ |
| Pipeline | Leads | `/leads` | sales+ |
| Admin | Users & Roles | `/users` | admin |
| Admin | Settings | `/settings` | admin |

A Sales-only user sees: Dashboard, Leads. That's it — no Content section renders for them at all (not just disabled, not rendered).

---

## 2. Route-by-route spec

Each entry: **purpose**, **API calls**, **entity**, **key components**, **states to build**.

### `/dashboard`
- **Purpose:** landing screen after login. At-a-glance snapshot.
- **API:** `GET /api/admin/leads/summary` (count by tier/stage), `GET /api/admin/analytics/pageviews` (category engagement)
- **Entity:** derived/aggregate, no single table
- **Components:** `<StatCard>`, `<LeadTierChart>`, `<DraftContentList>`
- **States:** loading skeleton, empty (no leads yet), error toast on fetch failure

### `/categories`
- **Purpose:** list the 4 `project_categories`, status badges.
- **API:** `GET /api/categories` (admin variant returns drafts too — see architecture doc §10, extend with `?includeDrafts=true` for authenticated calls)
- **Entity:** `project_categories`
- **Components:** `<CategoryListTable>`, `<StatusBadge>`
- **States:** loading, empty (should never realistically be empty — seed guarantees 4), error

### `/categories/[id]`
- **Purpose:** edit one category — fields, tags, component groups, cover image, live preview, publish toggle.
- **API:** `GET /api/admin/categories/:id`, `PATCH /api/admin/categories/:id`, image upload via ImageKit client SDK → save returned URL to `cover_image_url`
- **Entity:** `project_categories`, `category_tags`, `category_components`
- **Components:** `<CategoryForm>`, `<TagEditor>` (drag-reorder), `<ComponentGroupEditor>` (3 tabs: core/deliverables/stack), `<ImageUploader>`, `<LivePreviewPane>` (renders the same `<CategoryCard>` component the public site uses, imported from `packages/ui`)
- **States:** loading, unsaved-changes guard on nav-away, save success/error, publish confirmation

### `/categories/[id]/deliverables`
- **Purpose:** attach/detach `deliverables` to this category via the join table.
- **API:** `GET /api/admin/categories/:id/deliverables`, `POST`/`DELETE /api/admin/category-deliverables`
- **Entity:** `category_deliverables` (join), `deliverables`
- **Components:** `<AttachedList>`, `<DeliverablePicker>` (searchable modal)
- **States:** loading, empty (no deliverables attached yet), error

### `/matrix`
- **Purpose:** edit the core/optional/n-a grid across all 4 categories.
- **API:** `GET /api/feature-matrix`, `PATCH /api/admin/matrix/:id`
- **Entity:** `feature_matrix`
- **Components:** `<MatrixGrid>` (per-cell `<MatrixCellSelect>`, enum-only, no free text)
- **States:** loading, per-cell save spinner (not full-page), error toast

### `/deliverables`
- **Purpose:** list/CRUD the 12 `deliverables` SKUs.
- **API:** `GET /api/deliverables`, `POST /api/admin/deliverables`
- **Entity:** `deliverables`
- **Components:** `<DeliverableListTable>`, `<AccentColorSwatch>`
- **States:** loading, empty, error, duplicate-code validation error (KVULI-PB-### must be unique)

### `/deliverables/[id]`
- **Purpose:** edit one deliverable — code, name, description, accent, optional icon image.
- **API:** `GET/PATCH /api/admin/deliverables/:id`
- **Entity:** `deliverables`
- **Components:** `<DeliverableForm>`, `<ImageUploader>`
- **States:** loading, save success/error

### `/verticals-stack`
- **Purpose:** two tabs on one page — 8 `verticals`, tech stack chips by layer.
- **API:** `GET/POST/PATCH /api/admin/verticals`, `GET/POST/PATCH /api/admin/tech-stack-items`
- **Entity:** `verticals`, `tech_stack_items`
- **Components:** `<TabbedPanel>`, `<VerticalCardEditor>`, `<StackChipEditor>` (with `is_addon` toggle)
- **States:** loading per tab, empty, error

### `/pages`
- **Purpose:** edit fixed-structure page content blocks for Home, Services, About only (Work/Blog/Careers are their own modules, not here).
- **API:** `GET/PATCH /api/admin/pages/:pageKey` where `pageKey ∈ {home, services, about}`
- **Entity:** content-block table (not yet in the 12-entity ERD — add as `page_content_blocks(page_key, field_key, value, updated_at)` if not already present; confirm against architecture doc before building)
- **Components:** `<PageTabs>`, `<FieldEditor>` (per block: headline, subhead, CTA label), `<PreviewFrame>`
- **States:** loading, unpublished-changes badge, preview vs. published diff indicator

### `/work`
- **Purpose:** list `case_studies`. Also where the `service_tags` master list is managed (modal, not a separate route — keeps the nav flat).
- **API:** `GET /api/admin/case-studies`, `GET/POST/PATCH /api/admin/service-tags`
- **Entity:** `case_studies`, `service_tags`
- **Components:** `<CaseStudyListTable>`, `<ManageTagsModal>` (add/rename/reorder service tags)
- **States:** loading, empty, error

### `/work/[id]`
- **Purpose:** edit one case study — project name, client name, summary, body, cover image, mockup gallery, service tags, technologies used, feature list, optional linked category, publish toggle.
- **API:** `GET/PATCH /api/admin/case-studies/:id`, `POST/DELETE /api/admin/case-studies/:id/images` (gallery), `POST/DELETE /api/admin/case-study-tags` (service tags), `POST/DELETE /api/admin/case-study-technologies` (tech), `POST/PATCH/DELETE /api/admin/case-studies/:id/features` (feature rows)
- **Entity:** `case_studies` (optional FK → `project_categories`), `case_study_images`, `service_tags` via `case_study_tags`, `tech_stack_items` via `case_study_technologies`, `case_study_features`
- **Components:** `<CaseStudyForm>` (project_name, client_name, summary, body), `<ImageUploader>` (cover image, single), `<MockupGallery>` (multi-image uploader, drag-reorder, per-image alt text), `<ServiceTagPicker>` (multi-select against `service_tags`), `<TechStackPicker>` (multi-select against the same `tech_stack_items` list used on `/verticals-stack` — searchable by name, since the list is 20+ items across 7 layers), `<FeatureListEditor>` (repeatable-row table: feature name + one-line description, add/remove/reorder rows — see the sample entry form for the exact layout), `<CategoryLinkPicker>` (optional, searchable)
- **States:** loading, save success/error, publish confirmation, gallery upload progress per image, empty gallery state, empty feature-list state ("no features added yet")

### SEO note on `/work?tech=:slug`
Server-rendered, not client-filtered — `generateMetadata` on the `/work` route reads the `tech` search param and, when present, sets the page `<title>`/description from that `tech_stack_items.seo_title` (e.g. "Next.js Developers — Our Work | Kvuli"). This keeps the route count flat (no `/work/technology/[slug]` needed) while still giving each technology a crawlable, distinctly-titled URL for search intent like "Next.js developers" or "PostgreSQL development agency."

### `/blog`
- **Purpose:** list `blog_posts`.
- **API:** `GET /api/admin/blog-posts`
- **Entity:** `blog_posts`
- **Components:** `<BlogListTable>`
- **States:** loading, empty, error

### `/blog/[id]`
- **Purpose:** edit one post — title, excerpt, body, cover image, author, publish.
- **API:** `GET/PATCH /api/admin/blog-posts/:id`
- **Entity:** `blog_posts` (FK → `users` for author)
- **Components:** `<BlogPostForm>`, `<ImageUploader>`, `<RichTextEditor>` (body field only)
- **States:** loading, autosave draft indicator, publish confirmation

### `/careers`
- **Purpose:** list `job_openings`.
- **API:** `GET /api/admin/job-openings`
- **Entity:** `job_openings`
- **Components:** `<JobListTable>`, `<StatusToggle>` (open/closed)
- **States:** loading, empty, error

### `/careers/[id]`
- **Purpose:** edit one job opening — title, location, employment type, description, apply target.
- **API:** `GET/PATCH /api/admin/job-openings/:id`
- **Entity:** `job_openings`
- **Components:** `<JobForm>`
- **States:** loading, save success/error

### `/leads`
- **Purpose:** Kanban board, 7 columns (funnel stages), filterable.
- **API:** `GET /api/admin/leads?stage=&tier=&category=`, `PATCH /api/admin/leads/:id` (drag-to-move updates `funnel_stage`)
- **Entity:** `leads`
- **Components:** `<KanbanBoard>`, `<LeadCard>` (tier badge, category chip), `<FilterBar>`
- **States:** loading, empty column, drag-in-flight optimistic update, error rollback

### `/leads/[id]`
- **Purpose:** lead detail — tier override, owner reassignment, notes, stage history.
- **API:** `GET/PATCH /api/admin/leads/:id`, `POST /api/admin/leads/:id/notes`
- **Entity:** `leads`
- **Components:** `<LeadDetailPanel>`, `<TierSelector>`, `<OwnerPicker>`, `<NotesThread>`, `<StageHistoryTimeline>`
- **States:** loading, save success/error

### `/users`
- **Purpose:** invite teammates, assign roles, view audit log.
- **API:** `GET /api/admin/users`, `POST /api/admin/users/invite`, `PATCH /api/admin/users/:id`, `DELETE /api/admin/users/:id`, `GET /api/admin/audit-log`
- **Entity:** `users`, audit log table
- **Components:** `<UserListTable>`, `<InviteModal>`, `<RoleSelect>`, `<AuditLogTable>`
- **States:** loading, invite-pending badge, error (duplicate email), empty audit log

### `/settings`
- **Purpose:** account settings + managed-service status (Neon, Upstash, ImageKit) for admin visibility only — no credential editing here.
- **API:** `GET /api/admin/settings/service-status`
- **Entity:** none (read-only health check)
- **Components:** `<ServiceStatusCard>` x3 (Neon, Upstash, ImageKit — green/red dot + last-checked timestamp)
- **States:** loading, degraded/down indicator per service

### `/login`
- **Purpose:** auth entry, outside the guarded layout.
- **API:** `POST /auth/login`
- **Components:** `<LoginForm>`
- **States:** loading, invalid-credentials error, redirect-on-success to `/dashboard`

---

## 3. RBAC matrix (route-level)

| Route | Admin | Editor | Sales |
|---|---|---|---|
| `/dashboard` | ✅ | ✅ | ✅ |
| `/categories`, `/matrix`, `/deliverables`, `/verticals-stack`, `/pages`, `/work`, `/blog`, `/careers` | ✅ | ✅ | ❌ (route not rendered) |
| `/leads` | ✅ | 👁 view-only, no edit controls rendered | ✅ |
| `/users`, `/settings` | ✅ | ❌ | ❌ |

If Editor hits `/leads` directly by URL: render the page, hide all mutation controls (drag-and-drop disabled, no edit buttons), because the API will 403 on any write attempt anyway — the UI should never let them try.

---

## 4. Shared components to build once (`packages/ui`)

Build these in `packages/ui` first — most routes above depend on at least one:

- `<ImageUploader>` — wraps ImageKit's upload SDK, returns a CDN URL, used on Categories, Deliverables, Work, Blog
- `<StatusBadge>` — draft/published, open/closed, reused across every content type
- `<CategoryCard>` — the exact component the public site renders; the admin's `<LivePreviewPane>` imports this directly so preview can never drift from production
- `<RoleGate>` — client-side wrapper that hides children if session role doesn't match, paired with (never a substitute for) the API guard
- `<KanbanBoard>` — generic, configured with 7 columns for Leads

## 5. Explicitly not building yet

Per the backlog's scope section — do not scaffold routes or entities for: applicant tracking on `/careers`, comment systems on `/blog`, AI Services (category D) automation UI, or billing/payments. If a story references one of these, stop and flag it rather than inferring a design.
