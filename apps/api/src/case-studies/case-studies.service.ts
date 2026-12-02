import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, eq, inArray } from 'drizzle-orm';
import {
  case_studies,
  case_study_features,
  case_study_images,
  case_study_services,
  case_study_tags,
  case_study_technologies,
  features as featureLibrary,
  project_categories,
  service_tags,
  services,
  tech_stack_items,
} from '@kvuli/database';
import { DRIZZLE, type Database } from '../database/database.module';
import { FeaturesService } from '../features/features.service';
import { CreateFeatureDto } from '../features/dto/create-feature.dto';
import { TestimonialsService } from '../testimonials/testimonials.service';
import { CreateCaseStudyDto } from './dto/create-case-study.dto';
import { UpdateCaseStudyDto } from './dto/update-case-study.dto';
import { CaseStudyImageInput } from './dto/case-study-image.dto';
import {
  CaseStudyFeatureInput,
  UpdateCaseStudyFeatureDto,
} from './dto/case-study-feature.dto';

// case_studies + its nested resources — see INFORMATION ARCHITECTURE.md §2
// (/work, /work/[id]).
//
// The neon-http driver Kvuli uses for `@kvuli/database` doesn't support
// interactive transactions (`db.transaction()` throws at runtime), so a
// multi-row create is a sequence of inserts rather than one atomic unit —
// the case_studies row always lands first, so a failure partway through
// leaves a real (if incomplete) case study rather than an orphaned child
// row. Revisit if this ever needs to be atomic (e.g. switch to the
// neon-serverless/websocket driver for this service).
//
// `case_study_features` is shared ownership with the Features Library
// module (see "FEATURES INFORMATION ARCHITECTURE.md" §1/§3) — FeaturesService
// is injected here only for the promote-to-library action, which reuses its
// `create()` (the same path /matrix's <AddFeatureModal> uses) rather than
// duplicating "insert a feature + 4 default category_features cells" here.
@Injectable()
export class CaseStudiesService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly featuresService: FeaturesService,
    private readonly testimonialsService: TestimonialsService,
  ) {}

  async findAll() {
    return this.db
      .select()
      .from(case_studies)
      .orderBy(asc(case_studies.sortOrder), asc(case_studies.projectName));
  }

  async findOne(id: string) {
    const [caseStudy] = await this.db
      .select()
      .from(case_studies)
      .where(eq(case_studies.id, id))
      .limit(1);

    if (!caseStudy) {
      throw new NotFoundException(`Case study ${id} not found`);
    }

    const [images, features, tags, technologies, linkedServices] =
      await Promise.all([
        this.db
          .select()
          .from(case_study_images)
          .where(eq(case_study_images.caseStudyId, id))
          .orderBy(asc(case_study_images.sortOrder)),
        this.featuresFor(id),
        this.db
          .select({
            id: service_tags.id,
            name: service_tags.name,
            slug: service_tags.slug,
          })
          .from(case_study_tags)
          .innerJoin(
            service_tags,
            eq(case_study_tags.serviceTagId, service_tags.id),
          )
          .where(eq(case_study_tags.caseStudyId, id)),
        this.db
          .select({
            id: tech_stack_items.id,
            name: tech_stack_items.name,
            slug: tech_stack_items.slug,
          })
          .from(case_study_technologies)
          .innerJoin(
            tech_stack_items,
            eq(case_study_technologies.techStackItemId, tech_stack_items.id),
          )
          .where(eq(case_study_technologies.caseStudyId, id)),
        // The Services Directory entries this case study proves — see
        // " SERVICES INFORMATION ARCHITECTURE.MD" §0/§1. Distinct from
        // `serviceTags` above (the older flat service_tags list).
        this.db
          .select({ id: services.id, name: services.name, slug: services.slug })
          .from(case_study_services)
          .innerJoin(services, eq(case_study_services.serviceId, services.id))
          .where(eq(case_study_services.caseStudyId, id)),
      ]);

    return {
      ...caseStudy,
      images,
      features,
      serviceTags: tags,
      technologies,
      services: linkedServices,
    };
  }

  async create(dto: CreateCaseStudyDto) {
    const {
      images,
      features,
      serviceTagIds,
      techStackItemIds,
      serviceIds,
      ...caseStudyFields
    } = dto;

    // Validate before any insert happens — there's no transaction to roll
    // back (see class comment), so a rejected feature must be caught before
    // the case_studies row (or anything else) is written.
    if (caseStudyFields.status === 'published' && features) {
      await this.assertFeaturesReadyForPublish(
        features.map((f) => f.featureId).filter((v): v is string => Boolean(v)),
      );
    }

    const [created] = await this.db
      .insert(case_studies)
      .values({
        ...caseStudyFields,
        publishedAt:
          caseStudyFields.status === 'published' ? new Date() : undefined,
      })
      .returning();

    await Promise.all([
      images && images.length > 0
        ? this.insertImages(created.id, images)
        : undefined,
      features && features.length > 0
        ? this.insertFeatures(created.id, features)
        : undefined,
      serviceTagIds && serviceTagIds.length > 0
        ? this.attachTags(created.id, serviceTagIds)
        : undefined,
      techStackItemIds && techStackItemIds.length > 0
        ? this.attachTechnologies(created.id, techStackItemIds)
        : undefined,
      serviceIds && serviceIds.length > 0
        ? this.attachServices(created.id, serviceIds)
        : undefined,
    ]);

    return this.findOne(created.id);
  }

  async update(id: string, dto: UpdateCaseStudyDto) {
    await this.assertExists(id);

    if (dto.status === 'published') {
      const linked = await this.db
        .select({ featureId: case_study_features.featureId })
        .from(case_study_features)
        .where(eq(case_study_features.caseStudyId, id));
      await this.assertFeaturesReadyForPublish(
        linked
          .map((row) => row.featureId)
          .filter((v): v is string => Boolean(v)),
      );
    }

    const patch: Partial<typeof case_studies.$inferInsert> = {
      ...dto,
      updatedAt: new Date(),
    };
    if (dto.status === 'published') {
      patch.publishedAt = new Date();
    }

    await this.db
      .update(case_studies)
      .set(patch)
      .where(eq(case_studies.id, id));
    return this.findOne(id);
  }

  async remove(id: string) {
    const [deleted] = await this.db
      .delete(case_studies)
      .where(eq(case_studies.id, id))
      .returning({ id: case_studies.id });

    if (!deleted) {
      throw new NotFoundException(`Case study ${id} not found`);
    }
    return { id: deleted.id };
  }

  // ── Public (published only) ───────────────────────────────────────────
  // See "CASE STUDIES INFORMATION ARCHITECTURE.md" §4: /work reads
  // published case_studies (+ headline features for the grid teaser);
  // /work/[slug] reads everything — full narrative, gallery, category
  // badge, service/tech chips, feature checklist. Batched (2 extra queries
  // regardless of row count) rather than N+1, same Map-grouping pattern as
  // FeaturesService.findAllForMatrix.

  async findPublished() {
    const rows = await this.db
      .select()
      .from(case_studies)
      .where(eq(case_studies.status, 'published'))
      .orderBy(asc(case_studies.sortOrder), asc(case_studies.projectName));

    if (rows.length === 0) return [];

    const categoryIds = [
      ...new Set(
        rows
          .map((row) => row.categoryId)
          .filter((v): v is string => Boolean(v)),
      ),
    ];
    const caseStudyIds = rows.map((row) => row.id);

    const [categories, headlineRows] = await Promise.all([
      this.categoriesByIds(categoryIds),
      this.db
        .select({
          caseStudyId: case_study_features.caseStudyId,
          id: case_study_features.id,
          featureName: featureLibrary.name,
          customName: case_study_features.customName,
        })
        .from(case_study_features)
        .leftJoin(
          featureLibrary,
          eq(case_study_features.featureId, featureLibrary.id),
        )
        .where(
          and(
            inArray(case_study_features.caseStudyId, caseStudyIds),
            eq(case_study_features.isHeadline, true),
          ),
        )
        .orderBy(asc(case_study_features.sortOrder)),
    ]);

    const categoryById = new Map(
      categories.map((category) => [category.id, category] as const),
    );
    const headlinesByCaseStudy = new Map<
      string,
      { id: string; name: string | null }[]
    >();
    for (const row of headlineRows) {
      const list = headlinesByCaseStudy.get(row.caseStudyId) ?? [];
      list.push({ id: row.id, name: row.featureName ?? row.customName });
      headlinesByCaseStudy.set(row.caseStudyId, list);
    }

    return rows.map((row) => ({
      ...row,
      category: row.categoryId
        ? (categoryById.get(row.categoryId) ?? null)
        : null,
      headlineFeatures: headlinesByCaseStudy.get(row.id) ?? [],
    }));
  }

  async findPublishedBySlug(slug: string) {
    const [caseStudy] = await this.db
      .select()
      .from(case_studies)
      .where(
        and(eq(case_studies.slug, slug), eq(case_studies.status, 'published')),
      )
      .limit(1);

    if (!caseStudy) {
      throw new NotFoundException(`Case study ${slug} not found`);
    }

    const [
      images,
      features,
      category,
      technologies,
      linkedServices,
      testimonials,
    ] = await Promise.all([
      this.db
        .select()
        .from(case_study_images)
        .where(eq(case_study_images.caseStudyId, caseStudy.id))
        .orderBy(asc(case_study_images.sortOrder)),
      this.featuresFor(caseStudy.id),
      this.categoryFor(caseStudy.categoryId),
      this.db
        .select({
          id: tech_stack_items.id,
          name: tech_stack_items.name,
          slug: tech_stack_items.slug,
        })
        .from(case_study_technologies)
        .innerJoin(
          tech_stack_items,
          eq(case_study_technologies.techStackItemId, tech_stack_items.id),
        )
        .where(eq(case_study_technologies.caseStudyId, caseStudy.id)),
      this.db
        .select({ id: services.id, name: services.name, slug: services.slug })
        .from(case_study_services)
        .innerJoin(services, eq(case_study_services.serviceId, services.id))
        .where(eq(case_study_services.caseStudyId, caseStudy.id)),
      // "TESTIMONIAL INFORMATION ARCHITECTURE.md" §6: "/work/[slug] —
      // testimonials where case_study_id matches" — published only,
      // already anonymization-substituted by TestimonialsService.
      this.testimonialsService.findPublishedForCaseStudy(caseStudy.id),
    ]);

    return {
      ...caseStudy,
      images,
      features,
      category,
      technologies,
      services: linkedServices,
      testimonials,
    };
  }

  private async categoryFor(categoryId: string | null) {
    if (!categoryId) return null;
    const [category] = await this.categoriesByIds([categoryId]);
    return category ?? null;
  }

  private async categoriesByIds(categoryIds: string[]) {
    if (categoryIds.length === 0) return [];
    return this.db
      .select({
        id: project_categories.id,
        name: project_categories.name,
        slug: project_categories.slug,
        icon: project_categories.icon,
      })
      .from(project_categories)
      .where(inArray(project_categories.id, categoryIds));
  }

  // ── Images ─────────────────────────────────────────────────────────────

  async addImage(caseStudyId: string, dto: CaseStudyImageInput) {
    await this.assertExists(caseStudyId);
    const [image] = await this.insertImages(caseStudyId, [dto]);
    return image;
  }

  async removeImage(caseStudyId: string, imageId: string) {
    await this.db
      .delete(case_study_images)
      .where(
        and(
          eq(case_study_images.id, imageId),
          eq(case_study_images.caseStudyId, caseStudyId),
        ),
      );
    return { id: imageId };
  }

  private insertImages(caseStudyId: string, images: CaseStudyImageInput[]) {
    return this.db
      .insert(case_study_images)
      .values(images.map((image) => ({ ...image, caseStudyId })))
      .returning();
  }

  // ── Features ───────────────────────────────────────────────────────────
  // See "FEATURES INFORMATION ARCHITECTURE.md" §1/§3 — case_study_features
  // is shared ownership with the Features Library module.

  async addFeature(caseStudyId: string, dto: CaseStudyFeatureInput) {
    const status = await this.getStatus(caseStudyId);
    if (status === 'published' && dto.featureId) {
      await this.assertFeaturesReadyForPublish([dto.featureId]);
    }
    const [feature] = await this.insertFeatures(caseStudyId, [dto]);
    return feature;
  }

  async updateFeature(
    caseStudyId: string,
    featureRowId: string,
    dto: UpdateCaseStudyFeatureDto,
  ) {
    if (dto.featureId) {
      const status = await this.getStatus(caseStudyId);
      if (status === 'published') {
        await this.assertFeaturesReadyForPublish([dto.featureId]);
      }
    }

    const [feature] = await this.db
      .update(case_study_features)
      .set({ ...dto, updatedAt: new Date() })
      .where(
        and(
          eq(case_study_features.id, featureRowId),
          eq(case_study_features.caseStudyId, caseStudyId),
        ),
      )
      .returning();

    if (!feature) {
      throw new NotFoundException(
        `Feature ${featureRowId} not found on case study ${caseStudyId}`,
      );
    }
    return feature;
  }

  async removeFeature(caseStudyId: string, featureRowId: string) {
    await this.db
      .delete(case_study_features)
      .where(
        and(
          eq(case_study_features.id, featureRowId),
          eq(case_study_features.caseStudyId, caseStudyId),
        ),
      );
    return { id: featureRowId };
  }

  /** Doc §3, "Promote-to-library action": creates a new `features` row (via
   *  the same path POST /admin/features uses — 4 default category_features
   *  cells included) and updates this row so `featureId` is set and
   *  `customName` is cleared, so the promotion doesn't leave a duplicate. */
  async promoteFeature(
    caseStudyId: string,
    featureRowId: string,
    dto: CreateFeatureDto,
  ) {
    const [row] = await this.db
      .select({ id: case_study_features.id })
      .from(case_study_features)
      .where(
        and(
          eq(case_study_features.id, featureRowId),
          eq(case_study_features.caseStudyId, caseStudyId),
        ),
      )
      .limit(1);

    if (!row) {
      throw new NotFoundException(
        `Feature ${featureRowId} not found on case study ${caseStudyId}`,
      );
    }

    const status = await this.getStatus(caseStudyId);
    if (status === 'published' && !dto.seoTitle) {
      throw new BadRequestException(
        'This case study is published — the new library feature needs an seo_title before it can be promoted (see FEATURES INFORMATION ARCHITECTURE.md §1).',
      );
    }

    const feature = await this.featuresService.create(dto);

    const [updated] = await this.db
      .update(case_study_features)
      .set({ featureId: feature.id, customName: null, updatedAt: new Date() })
      .where(eq(case_study_features.id, featureRowId))
      .returning();

    return updated;
  }

  private insertFeatures(
    caseStudyId: string,
    features: CaseStudyFeatureInput[],
  ) {
    for (const feature of features) {
      if (!feature.featureId && !feature.customName) {
        throw new BadRequestException(
          'Each feature row needs either featureId (library-linked) or customName (project-only) — see FEATURES INFORMATION ARCHITECTURE.md §1/§3.',
        );
      }
    }
    return this.db
      .insert(case_study_features)
      .values(features.map((feature) => ({ ...feature, caseStudyId })))
      .returning();
  }

  /** Assembles case_study_features rows with their linked library feature
   *  (name/slug/group/seoTitle) when featureId is set — null otherwise, for
   *  a custom-name-only row. Powers the editor's "filled dot" indicator and
   *  the public grouped checklist (doc §3/§5). */
  private async featuresFor(caseStudyId: string) {
    const rows = await this.db
      .select({
        id: case_study_features.id,
        caseStudyId: case_study_features.caseStudyId,
        featureId: case_study_features.featureId,
        customName: case_study_features.customName,
        descriptionOverride: case_study_features.descriptionOverride,
        isHeadline: case_study_features.isHeadline,
        sortOrder: case_study_features.sortOrder,
        createdAt: case_study_features.createdAt,
        updatedAt: case_study_features.updatedAt,
        featureName: featureLibrary.name,
        featureSlug: featureLibrary.slug,
        featureGroup: featureLibrary.group,
        featureSeoTitle: featureLibrary.seoTitle,
      })
      .from(case_study_features)
      .leftJoin(
        featureLibrary,
        eq(case_study_features.featureId, featureLibrary.id),
      )
      .where(eq(case_study_features.caseStudyId, caseStudyId))
      .orderBy(asc(case_study_features.sortOrder));

    return rows.map(
      ({
        featureName,
        featureSlug,
        featureGroup,
        featureSeoTitle,
        ...row
      }) => ({
        ...row,
        feature: row.featureId
          ? {
              id: row.featureId,
              name: featureName,
              slug: featureSlug,
              group: featureGroup,
              seoTitle: featureSeoTitle,
            }
          : null,
      }),
    );
  }

  /** Doc §1: features.seo_title is nullable at the schema level, but
   *  required before a feature is attached to any *published* case study —
   *  it's a genuine SEO landing page (/work?feature=:slug), not an internal
   *  filter. Checked whenever a case study transitions to (or already is)
   *  published and a library-linked feature is involved. */
  private async assertFeaturesReadyForPublish(featureIds: string[]) {
    const uniqueIds = [...new Set(featureIds)];
    if (uniqueIds.length === 0) return;

    const rows = await this.db
      .select({
        id: featureLibrary.id,
        name: featureLibrary.name,
        seoTitle: featureLibrary.seoTitle,
      })
      .from(featureLibrary)
      .where(inArray(featureLibrary.id, uniqueIds));

    const missing = rows.filter((row) => !row.seoTitle);
    if (missing.length > 0) {
      throw new BadRequestException(
        `These library features need an seo_title before use on a published case study (see FEATURES INFORMATION ARCHITECTURE.md §1): ${missing
          .map((row) => row.name)
          .join(', ')}`,
      );
    }
  }

  // ── Service tags ───────────────────────────────────────────────────────

  async attachTag(caseStudyId: string, serviceTagId: string) {
    await this.assertExists(caseStudyId);
    await this.attachTags(caseStudyId, [serviceTagId]);
    return { caseStudyId, serviceTagId };
  }

  async detachTag(caseStudyId: string, serviceTagId: string) {
    await this.db
      .delete(case_study_tags)
      .where(
        and(
          eq(case_study_tags.caseStudyId, caseStudyId),
          eq(case_study_tags.serviceTagId, serviceTagId),
        ),
      );
    return { caseStudyId, serviceTagId };
  }

  private attachTags(caseStudyId: string, serviceTagIds: string[]) {
    return this.db
      .insert(case_study_tags)
      .values(
        serviceTagIds.map((serviceTagId) => ({ caseStudyId, serviceTagId })),
      )
      .onConflictDoNothing();
  }

  // ── Technologies ───────────────────────────────────────────────────────

  async attachTechnology(caseStudyId: string, techStackItemId: string) {
    await this.assertExists(caseStudyId);
    await this.attachTechnologies(caseStudyId, [techStackItemId]);
    return { caseStudyId, techStackItemId };
  }

  async detachTechnology(caseStudyId: string, techStackItemId: string) {
    await this.db
      .delete(case_study_technologies)
      .where(
        and(
          eq(case_study_technologies.caseStudyId, caseStudyId),
          eq(case_study_technologies.techStackItemId, techStackItemId),
        ),
      );
    return { caseStudyId, techStackItemId };
  }

  private attachTechnologies(caseStudyId: string, techStackItemIds: string[]) {
    return this.db
      .insert(case_study_technologies)
      .values(
        techStackItemIds.map((techStackItemId) => ({
          caseStudyId,
          techStackItemId,
        })),
      )
      .onConflictDoNothing();
  }

  // ── Services (Directory) ──────────────────────────────────────────────

  async attachService(caseStudyId: string, serviceId: string) {
    await this.assertExists(caseStudyId);
    await this.attachServices(caseStudyId, [serviceId]);
    return { caseStudyId, serviceId };
  }

  async detachService(caseStudyId: string, serviceId: string) {
    await this.db
      .delete(case_study_services)
      .where(
        and(
          eq(case_study_services.caseStudyId, caseStudyId),
          eq(case_study_services.serviceId, serviceId),
        ),
      );
    return { caseStudyId, serviceId };
  }

  private attachServices(caseStudyId: string, serviceIds: string[]) {
    return this.db
      .insert(case_study_services)
      .values(serviceIds.map((serviceId) => ({ caseStudyId, serviceId })))
      .onConflictDoNothing();
  }

  // ── Shared ─────────────────────────────────────────────────────────────

  private async assertExists(id: string) {
    const [row] = await this.db
      .select({ id: case_studies.id })
      .from(case_studies)
      .where(eq(case_studies.id, id))
      .limit(1);

    if (!row) {
      throw new NotFoundException(`Case study ${id} not found`);
    }
  }

  private async getStatus(id: string) {
    const [row] = await this.db
      .select({ status: case_studies.status })
      .from(case_studies)
      .where(eq(case_studies.id, id))
      .limit(1);

    if (!row) {
      throw new NotFoundException(`Case study ${id} not found`);
    }
    return row.status;
  }
}
