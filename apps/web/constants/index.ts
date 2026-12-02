import {
  LayoutDashboard,
  LayoutGrid,
  Grid3x3,
  Package,
  Layers,
  Globe2,
  FileStack,
  Briefcase,
  Wrench,
  Newspaper,
  GraduationCap,
  Users,
  Settings,
  Building2,
  Quote,
  type LucideIcon,
} from 'lucide-react';
import { SiteNavLink } from '../types';

export const SITE_NAV_LINKS: readonly SiteNavLink[] = [
  { label: "Explore", href: "/explore", order: 1 },
  { label: "Work", href: "/work", order: 2 },
  { label: "Services", href: "/services", order: 3 },
  { label: "About", href: "/about", order: 4 },
  { label: "Resources", href: "/resources", order: 5 },
  { label: "Career", href: "/careers", order: 6 },
  { label: "Contact", href: "/contact", order: 7 },
  { label: "Blog", href: "/blog", order: 8 },
] as const;



export const FIELD_NAMES = {
  firstName: "First Name",
  email: "Email",
  password: "Password",
  jobTitle:"Job Title",

};
export const FIELD_TYPES = {
  firstName: "text",
  email: "email",
  password: "password",
  JobTitle:"text",
};

// ─────────────────────────────────────────────────────────────
// ADMIN NAV — mirrors "INFORMATION ARCHITECTURE.md" §1 (Navigation model).
// Routes are prefixed with /admin because this app lives inside apps/web
// rather than as the standalone apps/admin-web the doc was written for;
// section grouping and labels otherwise match the doc 1:1. Order deviates
// from that doc by request: Work leads Content (right after Dashboard),
// followed by Services — the new directory module from
// " SERVICES INFORMATION ARCHITECTURE.MD" §2 (/services, /services/[id]),
// distinct from the `service_tags` picker used on /work/[id].
//
// Also by explicit request: Verticals and Tech Stack are two separate nav
// items/routes (/admin/verticals, /admin/tech-stack), not the combined
// "Verticals & Stack" tabbed page "VERTICALS AND STACKS.md" §0 calls for.
// The two entities still have no FK relationship to each other (doc §0) —
// splitting the nav doesn't change that.
//
// `minRole` is the doc's role shorthand (all / editor+ / sales+ / admin).
// The users table currently only distinguishes USER vs ADMIN/SUPER_ADMIN
// (see packages/database/src/schema/users.ts ROLE_ENUM) — there is no
// Editor or Sales tier yet, so today only the "admin" tier is actually
// enforced (see RoleGate / Sidebar). The finer-grained values below are
// kept so the nav is ready to wire up once those roles exist.
// ─────────────────────────────────────────────────────────────
export type AdminMinRole = "all" | "editor+" | "sales+" | "admin";

export type AdminNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  minRole: AdminMinRole;
};

export type AdminNavSection = {
  section: string | null; // null = ungrouped (Dashboard)
  items: AdminNavItem[];
};

export const adminNavSections: AdminNavSection[] = [
  {
    section: null,
    items: [{ label: "Dashboard", href: "/admin", icon: LayoutDashboard, minRole: "all" }],
  },
  {
    section: "Content",
    items: [
      { label: "Work", href: "/admin/work", icon: Briefcase, minRole: "editor+" },
      { label: "Services", href: "/admin/services", icon: Wrench, minRole: "editor+" },
      { label: "Categories", href: "/admin/categories", icon: LayoutGrid, minRole: "editor+" },
      { label: "Feature Matrix", href: "/admin/matrix", icon: Grid3x3, minRole: "editor+" },
      { label: "Deliverables", href: "/admin/deliverables", icon: Package, minRole: "editor+" },
      { label: "Verticals", href: "/admin/verticals", icon: Globe2, minRole: "editor+" },
      { label: "Tech Stack", href: "/admin/tech-stack", icon: Layers, minRole: "editor+" },
      // Client directory — see "CLIENT INFORMATION ARCHITECTURE.md" §0/§1.
      { label: "Clients", href: "/admin/clients", icon: Building2, minRole: "editor+" },
      // Doc §2: testimonials are authored per-client, from a client's own
      // edit page (the "Testimonials" card of /clients/[id]) via
      // <TestimonialForm> — never from a standalone creation flow. This
      // route itself is the cross-client *view* (+ a "quick add" that
      // still routes through that same per-client create).
      { label: "Testimonials", href: "/admin/testimonials", icon: Quote, minRole: "editor+" },
      { label: "Pages", href: "/admin/pages", icon: FileStack, minRole: "editor+" },
      { label: "Blog", href: "/admin/blog", icon: Newspaper, minRole: "editor+" },
      { label: "Careers", href: "/admin/careers", icon: GraduationCap, minRole: "editor+" },
    ],
  },
  {
    section: "Pipeline",
    items: [{ label: "Leads", href: "/admin/leads", icon: Users, minRole: "sales+" }],
  },
  {
    section: "Admin",
    items: [
      { label: "Users & Roles", href: "/admin/users", icon: Users, minRole: "admin" },
      { label: "Settings", href: "/admin/settings", icon: Settings, minRole: "admin" },
    ],
  },
];