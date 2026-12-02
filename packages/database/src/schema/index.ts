// database/schema/index.ts
export * from "./users";                       // 1st — no dependencies
export * from "./agent_profiles";              // 2nd — depends on users
export * from "./agent_tool_permissions";      // 3rd — depends on agent_profiles
export * from "./agent_table_permissions";     // 4th — depends on agent_profiles
export * from "./audit_logs";                  // 5th — depends on users + agent_profiles

// Case studies (/work) — see INFORMATION ARCHITECTURE.md §2.
export * from "./service_tags";                // 6th — no dependencies
export * from "./tech_stack_items";            // 7th — no dependencies

// Feature Library (/matrix) — see "FEATURES INFORMATION ARCHITECTURE.md" §1.
// Exported before project_categories/case_studies: both category_features
// and case_study_features reference `features`.
export * from "./features";                    // 8th — no dependencies

// Categories (/categories) — see "CATEGORIES INFORMATION ARCHITECTURE.md" §1.
// Exported before case_studies: case_studies.category_id is a real FK into
// project_categories (doc §0 — a case study links to at most one category).
export * from "./project_categories";          // 9th — no dependencies
export * from "./category_tags";               // 10th — depends on project_categories
export * from "./category_components";         // 11th — depends on project_categories
export * from "./category_features";           // 12th — depends on project_categories + features

export * from "./case_studies";                // 13th — depends on users + project_categories
export * from "./case_study_images";           // 14th — depends on case_studies
export * from "./case_study_features";         // 15th — depends on case_studies + features
export * from "./case_study_tags";             // 16th — depends on case_studies + service_tags
export * from "./case_study_technologies";     // 17th — depends on case_studies + tech_stack_items

// Services Directory (/services) — see " SERVICES INFORMATION ARCHITECTURE.MD" §1.
export * from "./services";                    // 18th — depends on nothing new
export * from "./service_technologies";        // 19th — depends on services + tech_stack_items
export * from "./case_study_services";         // 20th — depends on case_studies + services

// Verticals & Stack (/verticals-stack) — see "VERTICALS AND STACKS.md" §1.
export * from "./verticals";                   // 21st — no dependencies (unrelated to tech_stack_items, see doc §0)

// Clients (/clients) — see "CLIENT INFORMATION ARCHITECTURE.md" §1. Exported
// after verticals: clients.vertical_id is a real FK into it.
export * from "./clients";                     // 22nd — depends on verticals

// Testimonials — see "TESTIMONIAL INFORMATION ARCHITECTURE.md" §2. Exported
// after clients + case_studies: testimonials.client_id (required) and
// testimonials.case_study_id (optional) are real FKs into both.
export * from "./testimonials";                // 23rd — depends on clients + case_studies
