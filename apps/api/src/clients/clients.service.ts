import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq, isNotNull } from 'drizzle-orm';
import { clients } from '@kvuli/database';
import { DRIZZLE, type Database } from '../database/database.module';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { TestimonialsService } from '../testimonials/testimonials.service';

// The client directory — see "CLIENT INFORMATION ARCHITECTURE.md" §1/§2.
// `testimonials` (Tab 2 of /clients/[id]) is a separate module
// (apps/api/src/testimonials) — see "TESTIMONIAL INFORMATION
// ARCHITECTURE.md" — this service only calls into it for the is_public
// side effect below (doc §5/§9), it doesn't own testimonial CRUD itself.
//
// case_studies.client_id doesn't exist yet either — case_studies still uses
// the free-text client_name column (doc §0 describes this module as the
// replacement for it, but wiring the Work module over is a separate,
// later task; see clients.ts's schema comment).
@Injectable()
export class ClientsService {
  constructor(
    @Inject(DRIZZLE) private readonly db: Database,
    private readonly testimonials: TestimonialsService,
  ) {}

  // ── Admin ──────────────────────────────────────────────────────────────

  async findAll() {
    return this.db
      .select()
      .from(clients)
      .orderBy(asc(clients.sortOrder), asc(clients.displayName));
  }

  async findOne(id: string) {
    const [client] = await this.db
      .select()
      .from(clients)
      .where(eq(clients.id, id))
      .limit(1);

    if (!client) {
      throw new NotFoundException(`Client ${id} not found`);
    }
    return client;
  }

  async create(dto: CreateClientDto) {
    const [client] = await this.db.insert(clients).values(dto).returning();
    return client;
  }

  async update(id: string, dto: UpdateClientDto) {
    const before = await this.findOne(id);

    const [client] = await this.db
      .update(clients)
      .set({ ...dto, updatedAt: new Date() })
      .where(eq(clients.id, id))
      .returning();

    // Doc §5/§9: flipping is_public true → false has to re-check every
    // published testimonial for this client, not just testimonials
    // created/edited after the flip — an already-published one with real
    // attribution can't be left showing it once the client goes
    // confidential. False → true (or no change) needs no action: a
    // testimonial already safe to show for a confidential client is still
    // safe to show once the client becomes public.
    if (before.isPublic && dto.isPublic === false) {
      await this.testimonials.demoteUnprotectedForClient(id);
    }

    return client;
  }

  async remove(id: string) {
    const [deleted] = await this.db
      .delete(clients)
      .where(eq(clients.id, id))
      .returning({ id: clients.id });

    if (!deleted) {
      throw new NotFoundException(`Client ${id} not found`);
    }
    return { id: deleted.id };
  }

  // ── Public (doc §4 — home page "Trusted by" logo strip) ────────────────
  // "clients where is_public = true and logo_url is set" — the doc's own
  // anonymization rule (§4) means a non-public client is never returned
  // here at all, not partially/anonymized; a logo strip has nothing
  // sensible to show for an anonymized entry.

  async findPublished() {
    return this.db
      .select()
      .from(clients)
      .where(and(eq(clients.isPublic, true), isNotNull(clients.avatarUrl)))
      .orderBy(asc(clients.sortOrder), asc(clients.displayName));
  }
}
