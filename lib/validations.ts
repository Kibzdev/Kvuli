import { z } from 'zod';

export const signupSchema = z.object({
    firstName:z.string().min(3),
    jobTitle:z.string().min(3),
    email: z.string().email(),
    password:z.string().min(8),
});

export const signInSchema= z.object({
    email: z.string(),
    password: z.string().min(8),
})

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Slug is always derived from the project title on the server.
 * Validated here so manually-supplied overrides conform to the same rules.
 * Pattern: lowercase letters, numbers, hyphens only — no spaces or specials.
 */
const slugSchema = z
  .string()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens")
  .describe("Auto-derived from title. Override only when necessary.");

/**
 * Project ID supports two strategies:
 *  - UUID      → system-generated, used when no custom ID is provided
 *  - KVULI-XXX → human-readable custom ID (KVULI-001, KVULI-042, etc.)
 * Both are valid at the schema level; the application layer decides which to use.
 */
const projectIdSchema = z.union([
  z.string().uuid(),
  z.string().regex(/^KVULI-\d{3,6}$/, "Custom ID must follow KVULI-001 format"),
]);

// ─────────────────────────────────────────────────────────────────────────────
// ENUMS
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Industry verticals — used for filtering on the Work section
 * and for "Projects like yours" matching against incoming clients.
 */
export const ProjectIndustry = z.enum([
  "fintech",
  "healthtech",
  "edtech",
  "logistics",
  "retail",
  "real-estate",
  "agriculture",
  "media",
  "hospitality",
  "nonprofit",
  "government",
  "other",
]);

/**
 * Service categories visible on the KVULI website Work section.
 * Sourced from NAV_SERVICES + additions for completeness.
 */
export const ProjectCategory = z.enum([
  "mobile",           // Native / cross-platform mobile apps
  "e-commerce",       // Online stores, product catalogues, checkout flows
  "marketplace",      // Multi-sided platforms (buyers + sellers)
  "saas",             // Multi-tenant SaaS platforms
  "ai-automation",    // AI-powered workflows, agents, automation tools
  "business-analysis",// Reporting, BI, analytics tools
  "dashboards",       // Operational / data dashboards
  "web-application",  // General web apps outside the above
  "system-architecture", // Infrastructure, API design, system design work
  "branding-design",  // Pure UI/UX or brand identity projects
]);

/**
 * Lo-Fi and Hi-Fi fidelity levels — used to type each design asset.
 */
export const DesignFidelity = z.enum(["lofi", "hifi"]);

/**
 * Supported asset types per the answers:
 *  - figma_embed  → Figma share/embed URL
 *  - image_url    → Hosted screenshot / export (Cloudinary, S3, etc.)
 *  - file_upload  → Raw file stored in your upload pipeline
 */
export const DesignAssetType = z.enum(["figma_embed", "image_url", "file_upload"]);

export const ProjectVisibility = z.enum(["public", "private", "featured"]);

// ─────────────────────────────────────────────────────────────────────────────
// DESIGN ASSETS  — Lo-Fi & Hi-Fi
// ─────────────────────────────────────────────────────────────────────────────

/**
 * A single design asset. One schema covers all three asset types
 * so the UI can render the correct preview component per type.
 */
const designAssetSchema = z.object({
  id:           z.string().uuid(),
  fidelity:     DesignFidelity,
  type:         DesignAssetType,

  // Populated when type === "figma_embed"
  figmaUrl: z.string().url().optional(),

  // Populated when type === "image_url"
  imageUrl: z.string().url().optional(),

  // Populated when type === "file_upload"
  fileKey:      z.string().optional(), // Storage key (S3 key, Cloudinary public_id, etc.)
  fileName:     z.string().optional(),
  fileSizeBytes: z.number().int().nonnegative().optional(),
  mimeType:     z.string().optional(), // e.g. "image/png", "application/pdf"

  // Shared display metadata
  caption:      z.string().max(200).optional(),
  displayOrder: z.number().int().nonnegative().default(0),
  isCover:      z.boolean().default(false), // Marks the hero asset per fidelity level
}).refine(
  (data) => {
    // Ensure the correct URL / key field is present for the chosen type
    if (data.type === "figma_embed")  return !!data.figmaUrl;
    if (data.type === "image_url")    return !!data.imageUrl;
    if (data.type === "file_upload")  return !!data.fileKey;
    return false;
  },
  { message: "Asset must include the matching URL or key for its type." }
);

/**
 * Groups Lo-Fi and Hi-Fi assets together.
 * Keeps them queryable independently while living in one place.
 */
const designAssetsSchema = z.object({
  lofi: z.array(designAssetSchema).default([]),
  hifi: z.array(designAssetSchema).default([]),
});

// ─────────────────────────────────────────────────────────────────────────────
// TECH STACK
// ─────────────────────────────────────────────────────────────────────────────

const techStackSchema = z.object({
  frontend:           z.array(z.string()).default([]), // ["Next.js", "Tailwind CSS v4"]
  backend:            z.array(z.string()).default([]), // ["Node.js", "tRPC"]
  database:           z.array(z.string()).default([]), // ["PostgreSQL", "Drizzle ORM"]
  infrastructure:     z.array(z.string()).default([]), // ["Vercel", "Cloudflare", "S3"]
  aiMl:               z.array(z.string()).default([]), // ["Claude API", "LangChain"]
  thirdPartyServices: z.array(z.string()).default([]), // ["Stripe", "Clerk", "Resend"]

  /**
   * Public-facing rationale shown on the project page.
   * Speaks to technical founders who want to understand the decisions.
   * e.g. "We chose Neon + Drizzle for serverless-friendly connection pooling..."
   */
  stackRationale: z.string().max(600).optional(),

  /**
   * Badge-ready list for the UI — renders as pill tags on project cards.
   * Keep to the 6–8 most recognisable tools; don't list everything.
   */
  displayBadges: z.array(z.object({
    name:     z.string().max(50),
    iconUrl:  z.string().url().optional(),
    category: z.enum([
      "frontend", "backend", "database",
      "infrastructure", "ai-ml", "third-party",
    ]),
  })).max(10).default([]),
});

// ─────────────────────────────────────────────────────────────────────────────
// WORK SECTION PROJECT SCHEMA  (stripped-down, client-facing)
// ─────────────────────────────────────────────────────────────────────────────

export const workProjectSchema = z.object({

  // ── Identity ───────────────────────────────────────────────────────────────

  /** System or human-readable ID. UUID or KVULI-001 format. */
  id: projectIdSchema,

  /** Derived from title on save. Lowercase, hyphens only. Used in page routing. */
  slug: slugSchema,

  /** Display title shown on project cards and the project page header. */
  title: z.string().min(2).max(120),

  /** One-liner shown beneath the title on cards. */
  tagline: z.string().max(200).optional(),

  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),

  // ── Classification ─────────────────────────────────────────────────────────

  /**
   * Primary service category — drives filtering on the Work section.
   * A project has one primary category; secondary tags use `additionalCategories`.
   */
  category: ProjectCategory,

  /** Up to 2 additional categories for cross-filtering. */
  additionalCategories: z.array(ProjectCategory).max(2).default([]),

  /** Industry vertical — used for "Projects like yours" matching. */
  industry: ProjectIndustry,

  // ── Visibility ─────────────────────────────────────────────────────────────

  visibility: ProjectVisibility.default("private"),
  isFeatured: z.boolean().default(false),
  publishedAt: z.coerce.date().optional(),

  // ── Overview ───────────────────────────────────────────────────────────────

  /**
   * Short project overview — 2–4 sentences.
   * Shown on the project card (truncated) and as the page intro.
   * Answers: what was built, for whom, and why it mattered.
   */
  overview: z.string().min(20).max(600),

  // ── Cover ──────────────────────────────────────────────────────────────────

  /**
   * Primary cover image URL — used as the project card hero and og:image.
   * Should be a high-quality render, mockup, or key screen.
   */
  coverUrl: z.string().url(),

  /**
   * Optional short video loop (mp4/webm) for animated card previews.
   * If present, autoplays muted on hover on the Work grid.
   */
  coverVideoUrl: z.string().url().optional(),

  // ── Design Assets — Lo-Fi & Hi-Fi ─────────────────────────────────────────

  /**
   * Lo-Fi and Hi-Fi design assets.
   * Each asset can be a Figma embed, a hosted image URL, or a file upload.
   * Assets are grouped by fidelity so the project page can render
   * a Lo-Fi → Hi-Fi progression story.
   */
  designs: designAssetsSchema,

  // ── Tech Stack ─────────────────────────────────────────────────────────────

  techStack: techStackSchema,

  // ── Outcomes — lightweight for this schema ─────────────────────────────────

  /**
   * 2–5 punchy outcome metrics shown as stat callouts on the project page.
   * e.g. { label: "Faster onboarding", value: "60%" }
   */
  outcomes: z.array(z.object({
    label:   z.string().max(80),
    value:   z.string().max(40),
    context: z.string().max(200).optional(),
  })).max(5).default([]),

  // ── External Links ─────────────────────────────────────────────────────────

  links: z.array(z.object({
    label: z.string().max(60),
    url:   z.string().url(),
    type:  z.enum(["live", "demo", "case_study", "figma", "docs", "other"]),
  })).default([]),

  // ── SEO ────────────────────────────────────────────────────────────────────

  seo: z.object({
    title:       z.string().max(70).optional(),
    description: z.string().max(160).optional(),
    ogImageUrl:  z.string().url().optional(),
    keywords:    z.array(z.string()).max(10).default([]),
  }).optional(),

});

// ─────────────────────────────────────────────────────────────────────────────
// DERIVED TYPES
// ─────────────────────────────────────────────────────────────────────────────

export type WorkProject    = z.infer<typeof workProjectSchema>;
export type DesignAsset    = z.infer<typeof designAssetSchema>;
export type DesignAssets   = z.infer<typeof designAssetsSchema>;
export type WorkTechStack  = z.infer<typeof techStackSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// MUTATION SCHEMAS — API / server action helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Used when creating a new project. ID, slug, and timestamps are server-assigned. */
export const createWorkProjectSchema = workProjectSchema.omit({
  id:        true,
  slug:      true,  // derived from title server-side
  createdAt: true,
  updatedAt: true,
});

/** Used for PATCH updates — all fields optional except the ones being changed. */
export const updateWorkProjectSchema = workProjectSchema
  .omit({ id: true, createdAt: true, updatedAt: true })
  .partial()
export type CreateWorkProject = z.infer<typeof createWorkProjectSchema>;
export type UpdateWorkProject = z.infer<typeof updateWorkProjectSchema>;
export type FormValues = z.infer<typeof createWorkProjectSchema>;