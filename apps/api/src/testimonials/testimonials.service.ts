import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, eq, inArray, isNull, or } from 'drizzle-orm';
import { testimonials, clients, case_studies } from '@kvuli/database';
import { DRIZZLE, type Database } from '../database/database.module';
import { CreateTestimonialDto } from './dto/create-testimonial.dto';
import { UpdateTestimonialDto } from './dto/update-testimonial.dto';

type TestimonialRow = typeof testimonials.$inferSelect;

/** The public rendering shape (doc §5): a non-public client's testimonial
 *  substitutes `anonymized_byline` in place of `author_name`/`author_title`
 *  wherever it appears publicly — "a rendering substitution, not a data
 *  redaction," so the real fields stay untouched in the row itself, this
 *  only affects what leaves this function. The photo is dropped too for a
 *  non-public client: showing a real photo while hiding the name would
 *  defeat the point of the substitution (doc §5 doesn't say this
 *  explicitly for the photo, but leaving an identifiable photo up
 *  contradicts "could identify an NDA'd client even without naming the
 *  company outright"). */
export function toPublicTestimonial(
  row: TestimonialRow,
  clientIsPublic: boolean,
) {
  const { anonymizedByline, ...rest } = row;
  if (clientIsPublic) {
    return { ...rest, anonymized: false as const };
  }
  return {
    ...rest,
    authorName: anonymizedByline ?? row.authorName,
    authorTitle: null,
    authorPhotoUrl: null,
    anonymized: true as const,
  };
}

// Testimonials — see "TESTIMONIAL INFORMATION ARCHITECTURE.md". Authoring
// (create/edit) is managed as a tab inside /clients/[id] (doc §0/§4) —
// there's still no standalone *creation* flow. `findAll` below is the one
// exception: a read-only cross-client list for /admin/testimonials, the
// "future cross-client view" the nav placeholder for this route always
// anticipated, added on explicit request once the per-client tab existed
// to link out to.
@Injectable()
export class TestimonialsService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  // ── Admin — cross-client (the /admin/testimonials list page) ───────────

  async findAll() {
    const rows = await this.db
      .select({
        testimonial: testimonials,
        clientDisplayName: clients.displayName,
        clientSlug: clients.slug,
      })
      .from(testimonials)
      .innerJoin(clients, eq(testimonials.clientId, clients.id))
      .orderBy(asc(testimonials.sortOrder), asc(testimonials.createdAt));

    const caseStudyIds = [
      ...new Set(
        rows
          .map((row) => row.testimonial.caseStudyId)
          .filter((v): v is string => Boolean(v)),
      ),
    ];
    const caseStudyRows =
      caseStudyIds.length > 0
        ? await this.db
            .select({
              id: case_studies.id,
              projectName: case_studies.projectName,
            })
            .from(case_studies)
            .where(inArray(case_studies.id, caseStudyIds))
        : [];
    const caseStudyNameById = new Map(
      caseStudyRows.map((row) => [row.id, row.projectName] as const),
    );

    return rows.map(({ testimonial, clientDisplayName, clientSlug }) => ({
      ...testimonial,
      client: {
        id: testimonial.clientId,
        displayName: clientDisplayName,
        slug: clientSlug,
      },
      caseStudyName: testimonial.caseStudyId
        ? (caseStudyNameById.get(testimonial.caseStudyId) ?? null)
        : null,
    }));
  }

  // ── Admin — scoped to one client (doc §0/§4) ────────────────────────────

  async findForClient(clientId: string) {
    await this.assertClientExists(clientId);
    return this.db
      .select()
      .from(testimonials)
      .where(eq(testimonials.clientId, clientId))
      .orderBy(asc(testimonials.sortOrder), asc(testimonials.createdAt));
  }

  async create(clientId: string, dto: CreateTestimonialDto) {
    await this.assertClientExists(clientId);
    if (dto.caseStudyId) {
      await this.assertCaseStudyExists(dto.caseStudyId);
    }
    this.assertHasQuoteOrVideo(dto.quoteContent, dto.videoUrl);
    if (dto.status === 'published') {
      await this.assertReadyForPublish(clientId, dto.anonymizedByline);
    }

    const [created] = await this.db
      .insert(testimonials)
      .values({ ...dto, clientId })
      .returning();
    return created;
  }

  async findOne(id: string) {
    const row = await this.getOrThrow(id);
    return row;
  }

  async update(id: string, dto: UpdateTestimonialDto) {
    const existing = await this.getOrThrow(id);

    if (dto.caseStudyId) {
      await this.assertCaseStudyExists(dto.caseStudyId);
    }

    // Validate against the *effective* row (existing values patched by
    // whatever this request actually changes) — a PATCH that only touches
    // `status` still needs to be checked against the quote/video content
    // already saved, not just what's in this request body.
    const effectiveQuote =
      dto.quoteContent !== undefined ? dto.quoteContent : existing.quoteContent;
    const effectiveVideo =
      dto.videoUrl !== undefined ? dto.videoUrl : existing.videoUrl;
    this.assertHasQuoteOrVideo(effectiveQuote, effectiveVideo);

    const effectiveStatus = dto.status ?? existing.status;
    if (effectiveStatus === 'published') {
      const effectiveByline =
        dto.anonymizedByline !== undefined
          ? dto.anonymizedByline
          : existing.anonymizedByline;
      await this.assertReadyForPublish(existing.clientId, effectiveByline);
    }

    const [updated] = await this.db
      .update(testimonials)
      .set({ ...dto, updatedAt: new Date() })
      .where(eq(testimonials.id, id))
      .returning();
    return updated;
  }

  async remove(id: string) {
    const [deleted] = await this.db
      .delete(testimonials)
      .where(eq(testimonials.id, id))
      .returning({ id: testimonials.id });

    if (!deleted) {
      throw new NotFoundException(`Testimonial ${id} not found`);
    }
    return { id: deleted.id };
  }

  // ── Public (doc §6/§7) ───────────────────────────────────────────────────

  /** GET /api/testimonials?featured=true — Home carousel. Mixes company and
   *  individual clients freely (doc §6); each row goes through the same
   *  anonymization substitution as any other public surface. */
  async findFeaturedPublished() {
    const rows = await this.db
      .select({ testimonial: testimonials, clientIsPublic: clients.isPublic })
      .from(testimonials)
      .innerJoin(clients, eq(testimonials.clientId, clients.id))
      .where(
        and(
          eq(testimonials.isFeatured, true),
          eq(testimonials.status, 'published'),
        ),
      )
      .orderBy(asc(testimonials.sortOrder), asc(testimonials.createdAt));

    return rows.map(({ testimonial, clientIsPublic }) =>
      toPublicTestimonial(testimonial, clientIsPublic),
    );
  }

  /** Used by CaseStudiesService.findPublishedBySlug — doc §6: "/work/[slug]
   *  — testimonials where case_study_id matches." Kept here (rather than
   *  duplicated in case-studies.service.ts) so the anonymization rule has
   *  exactly one implementation. */
  async findPublishedForCaseStudy(caseStudyId: string) {
    const rows = await this.db
      .select({ testimonial: testimonials, clientIsPublic: clients.isPublic })
      .from(testimonials)
      .innerJoin(clients, eq(testimonials.clientId, clients.id))
      .where(
        and(
          eq(testimonials.caseStudyId, caseStudyId),
          eq(testimonials.status, 'published'),
        ),
      )
      .orderBy(asc(testimonials.sortOrder), asc(testimonials.createdAt));

    return rows.map(({ testimonial, clientIsPublic }) =>
      toPublicTestimonial(testimonial, clientIsPublic),
    );
  }

  // ── Cross-module side effect (doc §5/§9) ────────────────────────────────

  /** Called from ClientsService.update() whenever a client's is_public
   *  flips true → false (doc §9: "should be built alongside the Clients
   *  module's is_public toggle, not treated as a separate later story").
   *  Doc §5: "don't let an already-published testimonial with real
   *  attribution silently stay live once its client goes confidential" —
   *  demotes any published testimonial for this client that has no
   *  anonymized_byline back to draft, rather than deleting it or leaving
   *  real attribution live. An editor has to write a byline and
   *  republish. Testimonials that already have a byline stay published —
   *  they were already publish-safe for a non-public client. */
  async demoteUnprotectedForClient(clientId: string) {
    return this.db
      .update(testimonials)
      .set({ status: 'draft', updatedAt: new Date() })
      .where(
        and(
          eq(testimonials.clientId, clientId),
          eq(testimonials.status, 'published'),
          or(
            isNull(testimonials.anonymizedByline),
            eq(testimonials.anonymizedByline, ''),
          ),
        ),
      )
      .returning({ id: testimonials.id });
  }

  // ── Shared ────────────────────────────────────────────────────────────

  private async getOrThrow(id: string) {
    const [row] = await this.db
      .select()
      .from(testimonials)
      .where(eq(testimonials.id, id))
      .limit(1);
    if (!row) {
      throw new NotFoundException(`Testimonial ${id} not found`);
    }
    return row;
  }

  private async assertClientExists(clientId: string) {
    const [row] = await this.db
      .select({ id: clients.id })
      .from(clients)
      .where(eq(clients.id, clientId))
      .limit(1);
    if (!row) {
      throw new NotFoundException(`Client ${clientId} not found`);
    }
  }

  private async assertCaseStudyExists(caseStudyId: string) {
    const [row] = await this.db
      .select({ id: case_studies.id })
      .from(case_studies)
      .where(eq(case_studies.id, caseStudyId))
      .limit(1);
    if (!row) {
      throw new NotFoundException(`Case study ${caseStudyId} not found`);
    }
  }

  /** Doc §2: "a testimonial needs at least one of quote_content or
   *  video_url ... enforce this as an admin-form validation rule, not a
   *  database constraint" — applied here at the API layer too, which is
   *  where a form's requests actually land; still no DB CHECK constraint,
   *  matching the doc's specific objection to that. */
  private assertHasQuoteOrVideo(
    quoteContent?: string | null,
    videoUrl?: string | null,
  ) {
    if (!quoteContent?.trim() && !videoUrl?.trim()) {
      throw new BadRequestException(
        'A testimonial needs a written quote, a video, or both — it cannot have neither.',
      );
    }
  }

  /** Doc §5, enforcement flow steps 1–2. */
  private async assertReadyForPublish(
    clientId: string,
    anonymizedByline?: string | null,
  ) {
    const [client] = await this.db
      .select({ isPublic: clients.isPublic })
      .from(clients)
      .where(eq(clients.id, clientId))
      .limit(1);

    if (client && !client.isPublic && !anonymizedByline?.trim()) {
      throw new BadRequestException(
        'This client is confidential — write a public-safe byline before publishing.',
      );
    }
  }
}
