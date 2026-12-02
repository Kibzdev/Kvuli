# Kvuli Testimonials — Information Architecture

**For: Claude Code, scaffolding the testimonials tab/screens in `apps/admin-web` and their public rendering in `apps/public-site`**
**Companion docs:** `kvuli-admin-dashboard-architecture.html` (§03 `testimonials` entity, §04 normalization insights), `kvuli-clients-testimonials-ia.md` (the parent module doc — this file goes deeper specifically on testimonials and their relationship to `clients`), `kvuli-case-study-ia.md` (owns `case_studies`, which testimonials optionally link to)

A testimonial is not really its own standalone thing — it's always a statement *about a client relationship*, sometimes anchored to one specific project. Every design decision below follows from that one fact.

---

## 0. The relationship to `clients`, stated precisely

```
clients (1) ──────< (many) testimonials >────── (0 or 1) case_studies
   required FK                              optional FK
```

- **`testimonials.client_id` is required, never null.** A testimonial with no client is meaningless — there's no such thing as a testimonial that isn't about someone.
- **`testimonials.case_study_id` is optional.** Some testimonials are about one specific project ("the booking platform changed how we operate"); others are about the relationship in general ("Kvuli's been a great partner across three builds now"). Forcing every testimonial to pick a single project would lose the second kind entirely.
- **A client can have zero, one, or many testimonials.** No constraint requires a client to have any — plenty of clients will exist in the directory purely because they have case studies, with no testimonial ever collected.
- **A testimonial cannot exist independent of a client**, but a client can exist independent of any testimonial. The dependency only runs one direction.

This is why testimonials are managed as **a tab inside `/clients/[id]`**, not a standalone top-level admin route — creating one always starts from "which client is this about," never the reverse. See `kvuli-clients-testimonials-ia.md` §2 for the screen-level spec.

---

## 1. The two-person problem, and how the schema resolves it

A testimonial involves up to two distinct people, and conflating them is the most likely modeling mistake here:

| Question | Field | Lives on |
|---|---|---|
| Who did Kvuli actually work with — the decision-maker? | `contact_name`, `contact_title`, `contact_photo_url` | `clients` (only populated when `client_type = company`) |
| Who is actually quoted in *this* testimonial? | `author_name`, `author_title`, `author_photo_url` | `testimonials` |

These are independent fields, not one linked value. They're usually the same person — a small company's CEO is both the contact and the one giving the quote — but not always: an end-user, a different stakeholder, or (for a repeat client) a different contact person on a later project might be the one quoted. **The admin form pre-fills `author_*` from the client's `contact_*` (or `display_name`/`avatar_url` for an individual client) as a starting default when creating a new testimonial, then lets the editor override freely.** Once saved, editing the client's contact info does not retroactively change any existing testimonial's author fields — they're copied defaults, not live references.

---

## 2. Full field reference

| Field | Type | Notes |
|---|---|---|
| `id` | uuid, pk | |
| `client_id` | fk → clients | required |
| `case_study_id` | fk → case_studies | nullable |
| `author_name` | text | required |
| `author_title` | text | optional |
| `author_photo_url` | text | optional, ImageKit URL |
| `quote_content` | text | plain text — not rich text, see §3 |
| `video_url` | text | optional, ImageKit-hosted or external embed |
| `video_thumbnail_url` | text | optional |
| `anonymized_byline` | text | nullable — required before publish if the linked client is non-public, see §5 |
| `rating` | int | optional, 1–5 |
| `is_featured` | bool | surfaces on the Home carousel |
| `sort_order` | int | |
| `status` | enum | draft / published |

A testimonial needs **at least one of `quote_content` or `video_url`** — one without the other is fine (a video-only testimonial, or a written-only one), but a row with neither is invalid. Enforce this as an admin-form validation rule, not a database constraint (a CHECK across two nullable text columns is brittle to maintain as the schema evolves).

---

## 3. Why `quote_content` stays plain text

Every long-form field elsewhere in this system (`case_studies.problem_content`, `blog_posts.body`) uses the TipTap/JSON rich-text pipeline from `kvuli-case-study-ia.md` §3. Testimonials don't, deliberately: a quote is short, and headings or bullet lists inside a client's pull-quote would look manufactured and undermine its credibility as a real statement. A plain textarea with basic line-break support is the whole editing surface — no toolbar, no formatting marks.

---

## 4. Admin screen (recap — full spec in `kvuli-clients-testimonials-ia.md` §2)

Testimonials are created and edited from `/clients/[id]`'s second tab, never from a standalone route and never from the Work module's case study editor — even though a testimonial can link to a case study, that attachment happens here, scoped to the client already selected, via a `<CaseStudyLinkPicker>` restricted to *that client's own* case studies. This prevents the nonsensical state of attaching a testimonial to a project it was never actually about.

---

## 5. The anonymization rule, in full

If `clients.is_public = false`, a testimonial linked to that client cannot be published showing `author_name`/`author_title` verbatim — doing so could identify an NDA'd client even without naming the company outright.

**Enforcement flow:**
1. Editor attempts to publish a testimonial.
2. If the linked client is non-public and `anonymized_byline` is empty, block the publish action with a prompt: "This client is confidential — write a public-safe byline before publishing" (e.g. "Operations Director, Hospitality Client").
3. Once `anonymized_byline` is set, the public renderer uses it in place of `author_name`/`author_title` wherever this testimonial appears. The real fields remain visible in the admin record regardless — this is a rendering substitution, not a data redaction.

**If the linked client's `is_public` status changes after a testimonial is already published:** flipping a client from public to non-public should re-trigger this check — don't let an already-published testimonial with real attribution silently stay live once its client goes confidential. Flag this as a required side effect of the client `is_public` toggle, not just a rule enforced at testimonial-publish time.

---

## 6. Public rendering surfaces

| Location | Query | Notes |
|---|---|---|
| `/work/[slug]` | `testimonials` where `case_study_id` matches | Inline on the specific project page — written quote, video embed, or both |
| Home page carousel | `testimonials` where `is_featured = true` and `status = published` | Mixes company and individual clients freely — see below |
| "Trusted by" logo strip (Home) | `clients` where `is_public = true` and `client_type = company` and `avatar_url` is set | **Decision: individual clients are excluded from the logo strip.** A personal photo sitting among company logos reads inconsistently — individual clients surface through their testimonial instead, not a logo grid. |

**Why the carousel doesn't need the same exclusion:** a testimonial card already renders `author_photo_url` as a circular avatar next to a quote — that layout works identically whether the person represents a company or is the client themselves. The logo strip is the one surface that's genuinely logo-shaped; the carousel isn't, so there's no inconsistency to resolve there.

---

## 7. API surface (recap — full table in the architecture doc §10)

```
GET   /api/testimonials?featured=true          Public, cacheable — Home carousel
GET   /api/case-studies/:slug                  Public, cacheable — includes any testimonial for that case study
GET   /api/admin/clients/:id/testimonials       Editor+ — scoped list for the client's tab
POST  /api/admin/testimonials                   Editor+ — create/update
```

---

## 8. RBAC

Editor and Admin can write; Sales cannot see this screen (it's nested under Clients, which follows the same visibility rule as every other content module — not rendered, not just hidden).

---

## 9. Build order

1. `clients` must exist first — testimonials cannot be created without a client to attach to.
2. `case_studies` should exist before testimonials are linked to specific projects, though testimonial creation itself doesn't strictly require it (a general-relationship testimonial has no `case_study_id`).
3. The `is_public`-change side effect in §5 should be built alongside the Clients module's `is_public` toggle, not treated as a separate later story — it's a direct consequence of that field existing, not an independent feature.
