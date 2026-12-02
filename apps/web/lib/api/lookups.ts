import { request } from "./client";

// Shared reference lists — tech stack items are used by the New Case Study
// and New Service forms. See INFORMATION ARCHITECTURE.md §2 (/work) and
// " SERVICES INFORMATION ARCHITECTURE.MD" §1.
//
// `listServiceTags`/`ServiceTag` read the older flat `service_tags` list —
// no current form picker uses it (New Case Study's "Service tags" picker
// now sources from `services`, the Services Directory, via
// lib/api/services.ts's listServices — see CaseStudyForm.tsx). Kept here
// since the table and its API still exist (see service_tags.ts).

export interface ServiceTag {
  id: string;
  name: string;
  slug: string;
}

export interface TechStackItem {
  id: string;
  name: string;
  slug: string;
  layer: string;
}

export const listServiceTags = () => request<ServiceTag[]>("/service-tags");
export const listTechStackItems = () => request<TechStackItem[]>("/tech-stack-items");
