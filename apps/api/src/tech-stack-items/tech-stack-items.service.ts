import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { tech_stack_items } from '@kvuli/database';
import { DRIZZLE, type Database } from '../database/database.module';
import { CreateTechStackItemDto } from './dto/create-tech-stack-item.dto';
import { UpdateTechStackItemDto } from './dto/update-tech-stack-item.dto';

// The technology registry — single source of truth reused by the Work and
// Services modules' <TechStackPicker>. See "VERTICALS AND STACKS.md" §2/§5.
// No status/draft field (doc §1) — every row is live once saved, so
// findAll() here doubles as the full and the "published" list.
@Injectable()
export class TechStackItemsService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  findAll() {
    return this.db
      .select()
      .from(tech_stack_items)
      .orderBy(
        asc(tech_stack_items.layer),
        asc(tech_stack_items.sortOrder),
        asc(tech_stack_items.name),
      );
  }

  async findOne(id: string) {
    const [item] = await this.db
      .select()
      .from(tech_stack_items)
      .where(eq(tech_stack_items.id, id))
      .limit(1);

    if (!item) {
      throw new NotFoundException(`Tech stack item ${id} not found`);
    }
    return item;
  }

  async create(dto: CreateTechStackItemDto) {
    const [item] = await this.db
      .insert(tech_stack_items)
      .values(dto)
      .returning();
    return item;
  }

  async update(id: string, dto: UpdateTechStackItemDto) {
    const [item] = await this.db
      .update(tech_stack_items)
      .set({ ...dto, updatedAt: new Date() })
      .where(eq(tech_stack_items.id, id))
      .returning();

    if (!item) {
      throw new NotFoundException(`Tech stack item ${id} not found`);
    }
    return item;
  }

  async remove(id: string) {
    const [deleted] = await this.db
      .delete(tech_stack_items)
      .where(eq(tech_stack_items.id, id))
      .returning({ id: tech_stack_items.id });

    if (!deleted) {
      throw new NotFoundException(`Tech stack item ${id} not found`);
    }
    return { id: deleted.id };
  }
}
