import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, type SQL } from 'drizzle-orm';
import {
  case_studies,
  case_study_services,
  service_technologies,
  services,
  tech_stack_items,
} from '@kvuli/database';
import { DRIZZLE, type Database } from '../database/database.module';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';

// services + service_technologies + the case_study_services relation — see
// " SERVICES INFORMATION ARCHITECTURE.MD" §2 (admin) and §3 (public).
//
// Same non-atomic-create caveat as CaseStudiesService (see that file):
// neon-http doesn't support db.transaction(), so create() inserts the
// services row first, then attaches technologies.
@Injectable()
export class ServicesService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  // ── Admin ──────────────────────────────────────────────────────────────

  async findAll() {
    return this.db
      .select()
      .from(services)
      .orderBy(asc(services.sortOrder), asc(services.name));
  }

  async findOne(id: string) {
    const [service] = await this.db
      .select()
      .from(services)
      .where(eq(services.id, id))
      .limit(1);

    if (!service) {
      throw new NotFoundException(`Service ${id} not found`);
    }

    const [technologies, linkedCaseStudies] = await Promise.all([
      this.technologiesFor(eq(service_technologies.serviceId, id)),
      this.linkedCaseStudiesFor(eq(case_study_services.serviceId, id)),
    ]);

    return { ...service, technologies, caseStudies: linkedCaseStudies };
  }

  async create(dto: CreateServiceDto) {
    const { techStackItemIds, ...serviceFields } = dto;

    const [created] = await this.db
      .insert(services)
      .values(serviceFields)
      .returning();

    if (techStackItemIds && techStackItemIds.length > 0) {
      await this.attachTechnologies(created.id, techStackItemIds);
    }

    return this.findOne(created.id);
  }

  async update(id: string, dto: UpdateServiceDto) {
    await this.assertExists(id);

    await this.db
      .update(services)
      .set({ ...dto, updatedAt: new Date() })
      .where(eq(services.id, id));
    return this.findOne(id);
  }

  async remove(id: string) {
    const [deleted] = await this.db
      .delete(services)
      .where(eq(services.id, id))
      .returning({ id: services.id });

    if (!deleted) {
      throw new NotFoundException(`Service ${id} not found`);
    }
    return { id: deleted.id };
  }

  // ── Technologies ───────────────────────────────────────────────────────

  async attachTechnology(serviceId: string, techStackItemId: string) {
    await this.assertExists(serviceId);
    await this.attachTechnologies(serviceId, [techStackItemId]);
    return { serviceId, techStackItemId };
  }

  async detachTechnology(serviceId: string, techStackItemId: string) {
    await this.db
      .delete(service_technologies)
      .where(
        and(
          eq(service_technologies.serviceId, serviceId),
          eq(service_technologies.techStackItemId, techStackItemId),
        ),
      );
    return { serviceId, techStackItemId };
  }

  private attachTechnologies(serviceId: string, techStackItemIds: string[]) {
    return this.db
      .insert(service_technologies)
      .values(
        techStackItemIds.map((techStackItemId) => ({
          serviceId,
          techStackItemId,
        })),
      )
      .onConflictDoNothing();
  }

  // ── Public (published only) ───────────────────────────────────────────

  async findPublished() {
    return this.db
      .select()
      .from(services)
      .where(eq(services.status, 'published'))
      .orderBy(asc(services.sortOrder), asc(services.name));
  }

  async findPublishedBySlug(slug: string) {
    const [service] = await this.db
      .select()
      .from(services)
      .where(and(eq(services.slug, slug), eq(services.status, 'published')))
      .limit(1);

    if (!service) {
      throw new NotFoundException(`Service ${slug} not found`);
    }

    const [technologies, linkedCaseStudies] = await Promise.all([
      this.technologiesFor(eq(service_technologies.serviceId, service.id)),
      // Public detail only ever shows published proof — see doc §3
      // ("if a published service has zero linked case studies yet,
      // render ... without a broken/empty case-study grid section").
      this.linkedCaseStudiesFor(
        and(
          eq(case_study_services.serviceId, service.id),
          eq(case_studies.status, 'published'),
        ),
      ),
    ]);

    return { ...service, technologies, caseStudies: linkedCaseStudies };
  }

  // ── Shared ─────────────────────────────────────────────────────────────

  private technologiesFor(condition: SQL) {
    return this.db
      .select({
        id: tech_stack_items.id,
        name: tech_stack_items.name,
        slug: tech_stack_items.slug,
      })
      .from(service_technologies)
      .innerJoin(
        tech_stack_items,
        eq(service_technologies.techStackItemId, tech_stack_items.id),
      )
      .where(condition);
  }

  private linkedCaseStudiesFor(condition: SQL | undefined) {
    return this.db
      .select({
        id: case_studies.id,
        projectName: case_studies.projectName,
        slug: case_studies.slug,
        summary: case_studies.summary,
        coverImageUrl: case_studies.coverImageUrl,
      })
      .from(case_study_services)
      .innerJoin(
        case_studies,
        eq(case_study_services.caseStudyId, case_studies.id),
      )
      .where(condition);
  }

  private async assertExists(id: string) {
    const [row] = await this.db
      .select({ id: services.id })
      .from(services)
      .where(eq(services.id, id))
      .limit(1);

    if (!row) {
      throw new NotFoundException(`Service ${id} not found`);
    }
  }
}
