import { Inject, Injectable } from '@nestjs/common';
import { asc } from 'drizzle-orm';
import { service_tags } from '@kvuli/database';
import { DRIZZLE, type Database } from '../database/database.module';
import { CreateServiceTagDto } from './dto/create-service-tag.dto';

// Read/create only — full CRUD (rename/reorder/delete) belongs to the
// <ManageTagsModal> on /work and isn't built yet. See
// INFORMATION ARCHITECTURE.md §2 (/work) and §4.
@Injectable()
export class ServiceTagsService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  findAll() {
    return this.db
      .select()
      .from(service_tags)
      .orderBy(asc(service_tags.sortOrder), asc(service_tags.name));
  }

  async create(dto: CreateServiceTagDto) {
    const [tag] = await this.db.insert(service_tags).values(dto).returning();
    return tag;
  }
}
