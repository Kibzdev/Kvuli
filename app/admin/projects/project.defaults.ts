import { z } from "zod";
import { projectSchema } from "@/schemas/project";

type ProjectFormValues = z.infer<typeof projectSchema>;

export const getDefaultProjectValues = (): ProjectFormValues => ({
  id: crypto.randomUUID(),
  createdAt: new Date(),
  updatedAt: new Date(),

  meta: {
    title: "",
    slug: "",
    service: "web-applications",
    visibility: "private",
    isFeatured: false,
    publishedAt: undefined,

    seo: {
      title: "",
      description: "",
      ogImageUrl: "",
      keywords: [],
    },

    externalLinks: [],
  },

  caseStudy: {
    headline: "",
    hook: "",

    problem: {
      summary: "",
      painPoints: [],
      clientStage: "bootstrapped",
    },

    approach: {
      summary: "",
      phases: [],
      designDecisions: [],
    },

    outcomes: {
      summary: "",
      metrics: [],
    },

    startupRelevance: {
      industries: [],
      problemTags: [],
      startupChallenges: [],
    },

    cta: {
      label: "",
      href: "",
    },
  },

  design: {
    gallery: [],
    uxHighlights: [],
  },

  techStack: {
    frontend: [],
    backend: [],
    database: [],
    infrastructure: [],
    aiMl: [],
    thirdPartyServices: [],
    displayBadges: [],
  },

  collaboration: {
    engagementModel: "consulting",
    communicationChannels: [],
    keyCollaborationMoments: [],
  },

  internal: {
    status: "draft",
    priority: "normal",
    ownerId: "",
    labels: [],
    client: {
      name: "",
      isInternal: false,
    },
    team: [],
    milestones: [],
    repositories: [],
    ndaSigned: false,
    riskLevel: "low",
    risks: [],
  },
});