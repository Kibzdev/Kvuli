import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { verticals } from '@kvuli/database';
import { DRIZZLE, type Database } from '../database/database.module';
import { CreateVerticalDto } from './dto/create-vertical.dto';
import { UpdateVerticalDto } from './dto/update-vertical.dto';

// The 8 industry cards shown on the public site as a trust signal — see
// "VERTICALS AND STACKS.md" §2 (Verticals tab). No status/draft field
// (doc §1) — every row is live once saved.
@Injectable()
export class VerticalsService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  findAll() {
    return this.db.select().from(verticals).orderBy(asc(verticals.name));
  }

  async findOne(id: string) {
    const [vertical] = await this.db
      .select()
      .from(verticals)
      .where(eq(verticals.id, id))
      .limit(1);

    if (!vertical) {
      throw new NotFoundException(`Vertical ${id} not found`);
    }
    return vertical;
  }

  async create(dto: CreateVerticalDto) {
    const [vertical] = await this.db.insert(verticals).values(dto).returning();
    return vertical;
  }

  async update(id: string, dto: UpdateVerticalDto) {
    const [vertical] = await this.db
      .update(verticals)
      .set({ ...dto, updatedAt: new Date() })
      .where(eq(verticals.id, id))
      .returning();

    if (!vertical) {
      throw new NotFoundException(`Vertical ${id} not found`);
    }
    return vertical;
  }

  async remove(id: string) {
    const [deleted] = await this.db
      .delete(verticals)
      .where(eq(verticals.id, id))
      .returning({ id: verticals.id });

    if (!deleted) {
      throw new NotFoundException(`Vertical ${id} not found`);
    }
    return { id: deleted.id };
  }
}
