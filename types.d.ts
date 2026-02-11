
export type SiteNavLink = {
  label: string;
  href: string;
  order: number;
};

export type WorkItem = {
  id: string;
  title: string;
  coverImage: string;
  gallery: string[];
  slug?: string; // optional for landing page
};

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

