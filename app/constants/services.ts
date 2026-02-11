import { NavServiceItem, ServiceSpecification } from "../../types";

export const SERVICE_SPECS: ServiceSpecification[] = [
  /* =========================
     SaaS Development
  ========================== */
  {
    id: "saas-development",
    title: "SaaS Platform Development",
    positioning:
      "We build production-grade SaaS platforms with multi-tenancy, billing, and operational tooling embedded into the core architecture from day one.",

    capabilities: [
      {
        id: "multi-tenant",
        title: "Multi-Tenant Architecture",
        scope:
          "Tenant isolation strategies, org-based data partitioning, and scalable provisioning models."
      },
      {
        id: "billing",
        title: "Subscription & Billing",
        scope:
          "Tiered plans, usage-based pricing, invoicing, renewals, and payment provider integrations."
      },
      {
        id: "rbac",
        title: "RBAC & Identity",
        scope:
          "Organization roles, permission enforcement, invitations, and secure access control."
      },
      {
        id: "admin",
        title: "Platform Administration",
        scope:
          "Internal tooling for customer management, usage monitoring, and system governance."
      }
    ],

    deliverables: [
      {
        id: "codebase",
        title: "Production-Ready Codebase",
        description:
          "Clean, maintainable, and extensible code aligned with SaaS engineering best practices."
      },
      {
        id: "architecture",
        title: "System Architecture Blueprint",
        description:
          "Documented architecture covering tenancy, security boundaries, data models, and integrations."
      },
      {
        id: "billing-system",
        title: "Billing & Subscription Logic",
        description:
          "Fully implemented billing workflows integrated with selected payment providers."
      },
      {
        id: "admin-console",
        title: "Admin & Ops Console",
        description:
          "Operational dashboards for managing tenants, users, plans, and system health."
      }
    ],

    engagementModels: [
      {
        id: "fixed-scope",
        title: "Fixed-Scope Delivery",
        description:
          "Clearly defined scope, milestones, and timelines for well-scoped SaaS builds."
      },
      {
        id: "product-partnership",
        title: "Product Engineering Partnership",
        description:
          "Ongoing collaboration covering roadmap execution, iteration, and platform scaling."
      }
    ],

    faqs: [
      {
        question: "Do you build MVPs or only full-scale SaaS platforms?",
        answer:
          "We build MVPs on production-grade foundations so they can scale without re-architecture."
      },
      {
        question: "How do you handle data isolation in multi-tenant systems?",
        answer:
          "Isolation is enforced at both the data and application layers using proven tenancy patterns."
      },
      {
        question: "Can the platform support mobile apps later?",
        answer:
          "Yes. All SaaS systems are API-first and designed to support mobile and third-party clients."
      },
      {
        question: "What happens post-launch?",
        answer:
          "We support ongoing development, optimization, and scaling as the product matures."
      }
    ],

    idealFor: [
      "CTOs outsourcing execution",
      "Founders building SaaS products",
      "Enterprises launching internal platforms"
    ],

    cta: {
      label: "Discuss Your SaaS Platform",
      href: "/contact?service=saas-development"
    }
  },

  /* =========================
     Marketplace Platforms
  ========================== */
  {
    id: "marketplace-platforms",
    title: "Marketplace Platform Development",
    positioning:
      "We engineer multi-sided marketplaces with complex business logic, transactions, and operational control built into the platform core.",

    capabilities: [
      {
        id: "multi-sided",
        title: "Multi-Sided Architecture",
        scope:
          "Buyer, seller, and admin roles with isolated workflows and permissions."
      },
      {
        id: "transactions",
        title: "Transactions & Payouts",
        scope:
          "Order flows, escrow logic, commissions, settlements, and payout automation."
      },
      {
        id: "pricing",
        title: "Pricing & Fee Logic",
        scope:
          "Dynamic pricing models, platform fees, and revenue sharing rules."
      },
      {
        id: "trust",
        title: "Trust & Safety",
        scope:
          "Ratings, reviews, dispute handling, and moderation workflows."
      }
    ],

    deliverables: [
      {
        id: "marketplace-core",
        title: "Marketplace Core System",
        description:
          "End-to-end marketplace workflows covering discovery, transactions, and fulfillment."
      },
      {
        id: "admin-ops",
        title: "Marketplace Admin Tools",
        description:
          "Operational dashboards for managing users, listings, disputes, and payouts."
      }
    ],

    engagementModels: [
      {
        id: "platform-build",
        title: "End-to-End Platform Build",
        description:
          "Full marketplace development from architecture to production launch."
      },
      {
        id: "evolution",
        title: "Platform Evolution",
        description:
          "Ongoing feature development and optimization as the marketplace grows."
      }
    ],

    faqs: [
      {
        question: "Do you support both product and service marketplaces?",
        answer:
          "Yes. We build both transactional product marketplaces and service-based platforms."
      },
      {
        question: "Can complex commission rules be supported?",
        answer:
          "Yes. Commission, fee, and payout logic is modeled explicitly in the platform."
      }
    ],

    cta: {
      label: "Build a Marketplace Platform",
      href: "/contact?service=marketplace-platforms"
    }
  }

  /* 👉 You can continue adding:
     - Web Applications
     - AI Applications
     - Mobile Apps
     - System Architecture
  */
];

export const NAV_SERVICES: NavServiceItem[] = [
  {
    id: "web-apps",
    title: "Web Applications",
    href: "/services/web-applications"
  },
  {
    id: "saas",
    title: "SaaS Platforms",
    href: "/services/saas-development"
  },
  {
    id: "marketplaces",
    title: "Marketplaces",
    href: "/services/marketplace-platforms"
  },
  {
    id: "ai-apps",
    title: "AI Applications",
    href: "/services/ai-applications"
  },
  {
    id: "mobile",
    title: "Mobile Apps",
    href: "/services/mobile-apps"
  },
  {
    id: "architecture",
    title: "System Architecture",
    href: "/services/system-architecture"
  }
];
