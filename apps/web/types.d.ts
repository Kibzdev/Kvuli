
export type SiteNavLink = {
  label: string;
  href: string;
  order: number;
};

export type WorkItem = {
  id: string;
  title: string;
  coverImage: string | null;
  gallery: string[];
  slug?: string; // optional for landing page
  summary?: string;
  // The linked project_categories name, e.g. "Booking & Transaction" — see
  // "CATEGORIES INFORMATION ARCHITECTURE.md" §0. Absent when no category
  // is linked, not a placeholder string.
  categoryName?: string;
};


interface AuthCredentials {
firstName: string;
email: string;
password: string;
jobTitle?: string;



}

// ─────────────────────────────────────────────────────────────
// PROJECT TYPES (aligned with Zod schemas)
// ─────────────────────────────────────────────────────────────

// ENUMS (derived as union types)

export type ServiceId =
  | "saas-development"
  | "marketplace-platforms"
  | "web-applications"
  | "ai-applications"
  | "mobile-apps"
  | "system-architecture";

export type ProjectStatus =
  | "draft"
  | "in_progress"
  | "completed"
  | "on_hold"
  | "archived";

export type ProjectVisibility = "public" | "private" | "featured";

export type ProjectComplexity = "low" | "medium" | "high" | "enterprise";

export type TeamMemberRole =
  | "lead"
  | "frontend"
  | "backend"
  | "fullstack"
  | "devops"
  | "designer"
  | "qa"
  | "pm";

export type EngagementModelId =
  | "fixed-scope"
  | "product-partnership"
  | "platform-build"
  | "evolution"
  | "retainer"
  | "consulting";

// ─────────────────────────────────────────────────────────────
// CORE PROJECT STRUCTURE
// ─────────────────────────────────────────────────────────────

export interface ProjectMeta {
  title: string;
  slug: string;
  service: ServiceId;
  visibility: ProjectVisibility;
  isFeatured: boolean;
  publishedAt?: Date;

  seo: {
    title?: string;
    description?: string;
    ogImageUrl?: string;
    keywords: string[];
  };

  externalLinks: {
    label: string;
    url: string;
    type: "live" | "demo" | "docs" | "case_study" | "figma" | "other";
  }[];
}

// ─────────────────────────────────────────────────────────────

export interface ProjectCaseStudy {
  headline: string;
  hook: string;

  problem: {
    summary: string;
    painPoints: string[];
    clientStage:
      | "pre-seed"
      | "seed"
      | "series-a"
      | "series-b-plus"
      | "bootstrapped"
      | "enterprise-spinout";
  };

  approach: {
    summary: string;
    phases: {
      title: string;
      description: string;
      durationWeeks?: number;
    }[];
    designDecisions: {
      decision: string;
      rationale: string;
    }[];
  };

  outcomes: {
    summary: string;
    metrics: {
      label: string;
      value: string;
      context?: string;
    }[];
  };

  testimonial?: {
    quote: string;
    authorName: string;
    authorTitle?: string;
    avatarUrl?: string;
    companyLogoUrl?: string;
  };

  startupRelevance: {
    industries: string[];
    problemTags: string[];
    startupChallenges: (
      | "moving-fast-without-breaking-things"
      | "scaling-from-mvp"
      | "limited-engineering-bandwidth"
      | "technical-co-founder-gap"
      | "launching-in-new-market"
      | "fundraising-ready-product"
    )[];
  };

  cta: {
    label: string;
    href: string;
  };
}

// ─────────────────────────────────────────────────────────────

export interface ProjectDesign {
  coverImage?: string;
  thumbnail?: string;
  demoVideoUrl?: string;
  figmaUrl?: string;

  accessibilityNotes?: string;
  designSystemNotes?: string;

  gallery: {
    url: string;
    caption?: string;
    type: "screenshot" | "mockup" | "wireframe" | "diagram" | "video";
    displayOrder: number;
  }[];

  uxHighlights: {
    title: string;
    description: string;
    beforeImageUrl?: string;
    afterImageUrl?: string;
  }[];
}

// ─────────────────────────────────────────────────────────────

export interface ProjectTechStack {
  frontend: string[];
  backend: string[];
  database: string[];
  infrastructure: string[];
  aiMl: string[];
  thirdPartyServices: string[];

  stackRationale?: string;

  displayBadges: {
    name: string;
    iconUrl?: string;
    category:
      | "frontend"
      | "backend"
      | "database"
      | "infrastructure"
      | "ai-ml"
      | "third-party";
  }[];
}

// ─────────────────────────────────────────────────────────────

export interface ProjectCollaboration {
  workingStyle?: string;
  designSystemNotes?: string;
  projectDurationWeeks?: number;
  engagementModel: EngagementModelId;
  communicationChannels: string[];

  clientInvolvement?: "light" | "moderate" | "deep";
  teamSizeOnProject?: "solo" | "small-2-3" | "medium-4-6" | "large-7-plus";

  keyCollaborationMoments: {
    title: string;
    description: string;
  }[];
}

// ─────────────────────────────────────────────────────────────

export interface ProjectInternal {
  status: ProjectStatus;
  complexity?: ProjectComplexity;
  priority: "low" | "normal" | "high" | "critical";
  ownerId: string;

  labels: string[];
  internalNotes?: string;

  client: {
    id?: string;
    name: string;
    contactEmail?: string;
    contactPhone?: string;
    company?: string;
    isInternal: boolean;
  };

  team: {
    userId: string;
    name: string;
    role: TeamMemberRole;
    allocationPercent?: number;
    joinedAt: Date;
    leftAt?: Date;
  }[];

  startDate?: Date;
  targetEndDate?: Date;
  actualEndDate?: Date;

  milestones: {
    id: string;
    title: string;
    description?: string;
    dueDate: Date;
    completedAt?: Date;
    isComplete: boolean;
  }[];

  budget?: {
    currency: string;
    estimated: number;
    actual?: number;
    invoiced?: number;
    paid?: number;
    billingType: "fixed" | "time_and_materials" | "retainer" | "internal";
  };

  repositories: {
    provider: "github" | "gitlab" | "bitbucket" | "azure_devops" | "other";
    url: string;
    branch: string;
    isPrivate: boolean;
  }[];

  stagingUrl?: string;
  productionUrl?: string;

  riskLevel: "low" | "medium" | "high";
  risks: string[];

  ndaSigned: boolean;
  contractUrl?: string;

  archivedAt?: Date;
  archivedReason?: string;
}

// ─────────────────────────────────────────────────────────────

export interface Project {
  id: string;
  createdAt: Date;
  updatedAt: Date;

  meta: ProjectMeta;
  caseStudy: ProjectCaseStudy;
  design: ProjectDesign;
  techStack: ProjectTechStack;
  collaboration: ProjectCollaboration;

  internal: ProjectInternal;
}

// Public version (no internal data exposed)

export type PublicProject = Omit<Project, "internal">;
export type WorkFilter = {
  query: string;
  category?: string;
  industry?: string;
  technology?: string;
};
export interface NavServiceItem {
  id: string;
  title: string;
  href: string;
}

export interface ServiceCapability {
  id: string;
  title: string;
  scope: string;
}

export interface ServiceDeliverable {
  id: string;
  title: string;
  description: string;
}

export interface ServiceEngagementModel {
  id: string;
  title: string;
  description: string;
}

export interface ServiceFAQ {
  question: string;
  answer: string;
}

export interface ServiceCTA {
  label: string;
  href: string;
}

export interface ServiceSpecification {
  id: string;
  title: string;
  positioning: string;

  capabilities: ServiceCapability[];
  deliverables: ServiceDeliverable[];
  engagementModels: ServiceEngagementModel[];
  faqs: ServiceFAQ[];

  idealFor: string[];
  cta: ServiceCTA;
}
export interface ServiceHeroProps {
  title: string;
  positioning: string;
  ctaLabel?: string;
  ctaHref?: string;
  backgroundImage?: string;
}



export interface ServiceCapability {
  id: string;
  title: string;
  scope: string;
}

export interface ServiceDeliverable {
  id: string;
  title: string;
  description: string;
}

export interface EngagementModel {
  id: string;
  title: string;
  description: string;
}

export interface ServiceFAQ {
  question: string;
  answer: string;
}

export interface ServiceCTA {
  label: string;
  href: string;
}

export interface ServiceSpecification {
  id: string;
  title: string;
  positioning: string;
  capabilities: ServiceCapability[];
  deliverables: ServiceDeliverable[];
  engagementModels: EngagementModel[];
  faqs: ServiceFAQ[];
  idealFor?: string[];
  cta: ServiceCTA;
}





export interface Capability {
  id: string;
  title: string;
  scope: string;
}

export interface Deliverable {
  id: string;
  title: string;
  description: string;
}

export interface EngagementModel {
  id: string;
  title: string;
  description: string;
}

export interface FAQ {
  question: string;
  answer: string;
}

