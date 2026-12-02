# Kvuli Clients & Testimonials — Information Architecture

**For: Claude Code, scaffolding the `clients` module in `apps/admin-web` and its public rendering in `apps/public-site`**
**Companion docs:** `kvuli-admin-dashboard-architecture.html` (§03 entities incl. `clients`/`testimonials`, §04 normalization insights, §10 API surface, §06 module 9), `kvuli-case-study-ia.md` (owns `case_studies.client_id`, the FK into this module), `kvuli-verticals-stack-ia.md` (owns `verticals`, which this module optionally links to), `kvuli-admin-dashboard-ia.md` (full admin route spec)

This doc covers the module that replaced a single free-text field (`case_studies.client_name`) with a real client directory and a testimonials system. It's the newest module in the set and the one most directly tied to trust-building on the public site — logos, quotes, and video.

---

## 0. What this fixes, and the shape it takes

Before: `client_name` was text on `case_studies` — no logo, no website link, no way to know "Northbound Hospitality Group" on one project is the same client as on another, and no home for a testimonial. After: `clients` is a proper directory, `case_studies.client_id` is a plain FK (not a join table — one case study has exactly one client, one client can have many case studies), and `testimonials` is its own entity attached to a client and optionally to one specific project.

**This module owns `clients` and `testimonials`. It does not own `case_studies` or `verticals`** — it only attaches to both. Don't build client-editing UI inside the Work module, and don't build vertical-editing UI here.

### A client isn't always a company

`client_type` (`company` / `individual`) determines which fields apply:

| | Company | Individual |
|---|---|---|
| `display_name` | Company name — "Northbound Hospitality Group" | The person's name — "Jane Mwangi" |
| `avatar_url` | Company logo | Personal photo |
| `contact_name` / `contact_title` / `contact_photo_url` | The point of contact / decision-maker Kvuli deals with | Null — there's no separate contact distinct from the client themselves |

**Point of contact ≠ testimonial author — two different questions, kept as two different sets of fields.** `clients.contact_name` answers "who did Kvuli actually work with?" `testimonials.author_name` answers "who's quoted in this specific testimonial?" Usually the same person for a small company, but not required to be — a testimonial might come from an end-user, or a different team member than the primary contact. The admin UI should pre-fill a new testimonial's author fields from the client's contact info (or `display_name`/`avatar_url` for an individual client) as a starting default, but they stay independently editable, never linked at the data level.

---

## 1. Entities this module owns

| Table | Owned here | Key fields |
|---|---|---|
| `clients` | Yes, fully | `id`, `slug`, `client_type` (enum: company/individual), `display_name`, `avatar_url`, `website_url`, `description`, `vertical_id` (fk, nullable), `contact_name`, `contact_title`, `contact_photo_url` (all three nullable, applicable only when `client_type = company`), `is_public`, `sort_order` |
| `testimonials` | Yes, fully | `id`, `client_id` (fk, required), `case_study_id` (fk, nullable), `author_name`, `author_title`, `author_photo_url`, `quote_content`, `video_url`, `video_thumbnail_url`, `anonymized_byline` (nullable — see §5), `rating`, `is_featured`, `sort_order`, `status` |

**Touches, doesn't own:**

| Table | How |
|---|---|
| `case_studies` | Read/write `client_id` only, from this module's client-picker component; the Work module still owns everything else on that record |
| `verticals` | Read-only `vertical_id` dropdown, sourced from the Verticals & Stack module |

---

## 2. Admin routes

```
apps/admin-web/app/(dashboard)/
  clients/
    page.tsx
    [id]/page.tsx
```

### `/clients`
- **Purpose:** list all clients — logo thumbnail, company name, public/NDA status, case study count.
- **API:** `GET /api/admin/clients`
- **Components:** `<ClientListTable>`
- **States:** loading, empty (unlikely after seeding, but possible on a fresh install), error
- **Role:** editor+

### `/clients/[id]`
- **Purpose:** one page, two tabs — client details, and that client's testimonials.
- **Role:** editor+

**Tab 1 — Details**
- **API:** `GET/PATCH /api/admin/clients/:id`
- **Components:**
  - `client_type` toggle (company / individual) — switching it should not clear already-entered data, in case an editor toggles it back
  - `<ClientForm>` — `display_name` (label changes contextually: "Company name" vs "Full name" depending on `client_type`), `website_url`, `description`
  - `<ImageUploader>` — `avatar_url`, single image, label switches between "Logo" and "Photo" based on `client_type`, same shared component used across Work/Services/Categories
  - `<VerticalPicker>` — single-select dropdown against the existing `verticals` list (read-only source, owned by the Verticals & Stack module)
  - **Point of contact section — only rendered when `client_type = company`:** `contact_name`, `contact_title`, `<ImageUploader>` for `contact_photo_url`. Hidden entirely for individual clients, not just disabled, since it doesn't apply.
  - `is_public` toggle, with an inline warning when turning it off: "Existing testimonials from this client may need review before their next publish — see §5"
- **States:** loading, save success/error, avatar upload progress

**Tab 2 — Testimonials**
- **API:** `GET /api/admin/clients/:id/testimonials`, `POST/PATCH/DELETE /api/admin/testimonials`
- **Components:**
  - `<TestimonialListTable>` — scoped to this client only
  - `<TestimonialForm>` — `author_name`/`author_title` pre-filled from the client's `contact_name`/`contact_title` (company) or `display_name` (individual) when creating a new testimonial, independently editable after; `<ImageUploader>` for `author_photo_url` (similarly pre-filled from `contact_photo_url`/`avatar_url`); `quote_content` (plain textarea — short quote, deliberately not rich text, see §3); video upload or URL field; `rating` (optional 1–5); `<CaseStudyLinkPicker>` (optional, searchable, scoped to this client's own case studies only — a testimonial shouldn't link to a project it wasn't about); `is_featured` toggle; publish toggle
- **States:** loading, empty ("no testimonials yet for this client"), save success/error, video upload progress
- **Role:** editor+

**Do not** build testimonial creation from the Work module's case study editor, even though a testimonial can link to a case study. The attachment happens from here, via `<CaseStudyLinkPicker>` — same separation-of-concerns rule used everywhere else in this doc set (e.g. Services' read-only linked-case-studies list, Categories' deliverables sub-route).

---

## 3. Why `quote_content` is plain text, not rich text

Every other long-form field in this system (`case_studies.problem_content`, `blog_posts.body`) uses the TipTap/JSON rich-text pipeline from `kvuli-case-study-ia.md` §3. Testimonials deliberately don't: a quote is short, and adding headings/bullet lists to a client's pull-quote would look strange and undermine its authenticity as a real spoken/written statement. Keep it a plain textarea with basic line-break support — no editor, no toolbar.

---

## 4. Public rendering

| Public location | Reads | Behavior |
|---|---|---|
| `/work/[slug]` | `clients` via `case_studies.client_id`, `testimonials` where `case_study_id` matches | Client logo + name (linking to `website_url`) near the top of the page; if a testimonial exists for this specific project, render it inline — written quote, video embed, or both |
| Home page | `clients` where `is_public = true` and `logo_url` is set | "Trusted by" logo strip |
| Home page | `testimonials` where `is_featured = true` and `status = published` | Rotating testimonial carousel, mixing written and video |

**Anonymization rule, enforced at render time, not in the data:** if `clients.is_public = false`, the public renderer never shows `company_name` or `logo_url` — it falls back to a generated label from the linked vertical (e.g. "Confidential Hospitality Client"). If no vertical is linked, fall back to "Confidential Client." This applies everywhere a client would otherwise be named: the case study page, the logo strip (simply omit non-public clients from it entirely — an anonymized "logo" makes no sense), and any testimonial tied to that client.

---

## 5. The anonymization cascade to testimonials — the one workflow rule worth getting right

A testimonial's `author_name`/`author_title` are about a *person*, and revealing them can identify the client company even without stating its name. The rule:

- If a testimonial's linked client has `is_public = true`: render normally, full attribution.
- If `is_public = false`: the admin UI must block publishing the testimonial with real attribution and prompt the editor to write `anonymized_byline` (e.g. "Operations Director, Hospitality Client" — no real name/company). The public renderer uses `anonymized_byline` in place of `author_name`/`author_title` whenever the linked client is non-public; the real fields stay intact in the admin record either way.

This is enforced as an **admin UI validation step at publish time** — a testimonial for a non-public client with no `anonymized_byline` set should block the publish action with a clear prompt, not fail silently or publish the real name by default.

---

## 6. RBAC

Editor and Admin can write; Sales cannot see this module (not rendered, not just hidden) — same pattern as every other content module in this doc set.

---

## 7. Build order

1. `verticals` must exist first (already required by Sprint 3) — `<VerticalPicker>` reads it.
2. This module should be built **before or alongside** the Work module's client-linking, since `case_studies.client_id` depends on `clients` rows existing — seed clients before seeding case studies, not after.
3. Testimonial-to-case-study linking depends on case studies already existing — sequence testimonial data entry after the Work module has real published projects, not before.
