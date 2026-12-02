import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';
import {
  category_components,
  category_tags,
  project_categories,
} from '@kvuli/database';
import { DRIZZLE, type Database } from '../database/database.module';
import { CreateProjectCategoryDto } from './dto/create-category.dto';
import { UpdateProjectCategoryDto } from './dto/update-category.dto';
import { CategoryTagInput, UpdateCategoryTagDto } from './dto/category-tag.dto';
import {
  CategoryComponentInput,
  UpdateCategoryComponentDto,
} from './dto/category-component.dto';

// project_categories + its owned children (category_tags,
// category_components) — see "CATEGORIES INFORMATION ARCHITECTURE.md" §1/§2.
// Deliberately doesn't touch `category_deliverables`/`deliverables` — that
// join depends on the Deliverables module's `deliverables` table, which
// doesn't exist in this schema yet (see doc §2, "/categories/[id]/deliverables";
// flagged rather than stubbed with a table that isn't real).
//
// Same non-atomic-create caveat as CaseStudiesService/ServicesService:
// neon-http doesn't support db.transaction(), so create() inserts the
// category row first, then its nested tags/components.
@Injectable()
export class CategoriesService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  // ── Admin ──────────────────────────────────────────────────────────────

  async findAll() {
    return this.db
      .select()
      .from(project_categories)
      .orderBy(asc(project_categories.sortOrder), asc(project_categories.name));
  }

  async findOne(id: string) {
    const [category] = await this.db
      .select()
      .from(project_categories)
      .where(eq(project_categories.id, id))
      .limit(1);

    if (!category) {
      throw new NotFoundException(`Category ${id} not found`);
    }

    const [tags, components] = await Promise.all([
      this.db
        .select()
        .from(category_tags)
        .where(eq(category_tags.categoryId, id))
        .orderBy(asc(category_tags.sortOrder)),
      this.db
        .select()
        .from(category_components)
        .where(eq(category_components.categoryId, id))
        .orderBy(asc(category_components.sortOrder)),
    ]);

    return { ...category, tags, components };
  }

  async create(dto: CreateProjectCategoryDto) {
    const { tags, components, ...categoryFields } = dto;

    const [created] = await this.db
      .insert(project_categories)
      .values(categoryFields)
      .returning();

    await Promise.all([
      tags && tags.length > 0 ? this.insertTags(created.id, tags) : undefined,
      components && components.length > 0
        ? this.insertComponents(created.id, components)
        : undefined,
    ]);

    return this.findOne(created.id);
  }

  async update(id: string, dto: UpdateProjectCategoryDto) {
    await this.assertExists(id);

    await this.db
      .update(project_categories)
      .set({ ...dto, updatedAt: new Date() })
      .where(eq(project_categories.id, id));
    return this.findOne(id);
  }

  async remove(id: string) {
    const [deleted] = await this.db
      .delete(project_categories)
      .where(eq(project_categories.id, id))
      .returning({ id: project_categories.id });

    if (!deleted) {
      throw new NotFoundException(`Category ${id} not found`);
    }
    return { id: deleted.id };
  }

  // ── Tags ───────────────────────────────────────────────────────────────

  async addTag(categoryId: string, dto: CategoryTagInput) {
    await this.assertExists(categoryId);
    const [tag] = await this.insertTags(categoryId, [dto]);
    return tag;
  }

  async updateTag(
    categoryId: string,
    tagId: string,
    dto: UpdateCategoryTagDto,
  ) {
    const [tag] = await this.db
      .update(category_tags)
      .set({ ...dto, updatedAt: new Date() })
      .where(
        and(
          eq(category_tags.id, tagId),
          eq(category_tags.categoryId, categoryId),
        ),
      )
      .returning();

    if (!tag) {
      throw new NotFoundException(
        `Tag ${tagId} not found on category ${categoryId}`,
      );
    }
    return tag;
  }

  async removeTag(categoryId: string, tagId: string) {
    await this.db
      .delete(category_tags)
      .where(
        and(
          eq(category_tags.id, tagId),
          eq(category_tags.categoryId, categoryId),
        ),
      );
    return { id: tagId };
  }

  private insertTags(categoryId: string, tags: CategoryTagInput[]) {
    return this.db
      .insert(category_tags)
      .values(tags.map((tag) => ({ ...tag, categoryId })))
      .returning();
  }

  // ── Components ─────────────────────────────────────────────────────────

  async addComponent(categoryId: string, dto: CategoryComponentInput) {
    await this.assertExists(categoryId);
    const [component] = await this.insertComponents(categoryId, [dto]);
    return component;
  }

  async updateComponent(
    categoryId: string,
    componentId: string,
    dto: UpdateCategoryComponentDto,
  ) {
    const [component] = await this.db
      .update(category_components)
      .set({ ...dto, updatedAt: new Date() })
      .where(
        and(
          eq(category_components.id, componentId),
          eq(category_components.categoryId, categoryId),
        ),
      )
      .returning();

    if (!component) {
      throw new NotFoundException(
        `Component ${componentId} not found on category ${categoryId}`,
      );
    }
    return component;
  }

  async removeComponent(categoryId: string, componentId: string) {
    await this.db
      .delete(category_components)
      .where(
        and(
          eq(category_components.id, componentId),
          eq(category_components.categoryId, categoryId),
        ),
      );
    return { id: componentId };
  }

  private insertComponents(
    categoryId: string,
    components: CategoryComponentInput[],
  ) {
    return this.db
      .insert(category_components)
      .values(components.map((component) => ({ ...component, categoryId })))
      .returning();
  }

  // ── Public (published only) ───────────────────────────────────────────
  // See doc §4 — the /services "what we build" section and any /matrix
  // column labels read published categories, sorted, unauthenticated.

  async findPublished() {
    return this.db
      .select()
      .from(project_categories)
      .where(eq(project_categories.status, 'published'))
      .orderBy(asc(project_categories.sortOrder), asc(project_categories.name));
  }

  async findPublishedBySlug(slug: string) {
    const [category] = await this.db
      .select()
      .from(project_categories)
      .where(
        and(
          eq(project_categories.slug, slug),
          eq(project_categories.status, 'published'),
        ),
      )
      .limit(1);

    if (!category) {
      throw new NotFoundException(`Category ${slug} not found`);
    }

    const [tags, components] = await Promise.all([
      this.db
        .select()
        .from(category_tags)
        .where(eq(category_tags.categoryId, category.id))
        .orderBy(asc(category_tags.sortOrder)),
      this.db
        .select()
        .from(category_components)
        .where(eq(category_components.categoryId, category.id))
        .orderBy(asc(category_components.sortOrder)),
    ]);

    return { ...category, tags, components };
  }

  // ── Shared ─────────────────────────────────────────────────────────────

  private async assertExists(id: string) {
    const [row] = await this.db
      .select({ id: project_categories.id })
      .from(project_categories)
      .where(eq(project_categories.id, id))
      .limit(1);

    if (!row) {
      throw new NotFoundException(`Category ${id} not found`);
    }
  }
}
