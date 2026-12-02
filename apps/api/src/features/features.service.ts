import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import {
  category_features,
  features,
  project_categories,
} from '@kvuli/database';
import { DRIZZLE, type Database } from '../database/database.module';
import { CreateFeatureDto } from './dto/create-feature.dto';
import { UpdateFeatureDto } from './dto/update-feature.dto';
import {
  CreateCategoryFeatureDto,
  UpdateCategoryFeatureDto,
} from './dto/category-feature.dto';

// features + category_features (the comparison-grid cells) — see
// "FEATURES INFORMATION ARCHITECTURE.md" §1/§2. `case_study_features` is
// shared ownership with the Work module and lives in CaseStudiesService,
// not here (doc §1) — this service is injected into CaseStudiesModule
// purely so the "promote a custom row to a new library feature" action
// (doc §3) can reuse `create()`, the same path /matrix's <AddFeatureModal>
// uses, rather than duplicating the "insert feature + 4 default cells"
// logic in two places (doc §2's build-order note: "don't build a second
// modal for the same job" — the API-level analogue is not building a
// second creation path).
//
// Same non-atomic-create caveat as every other service here: neon-http
// doesn't support db.transaction(), so create() inserts the features row
// first, then its 4 default category_features cells.
@Injectable()
export class FeaturesService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  // ── Admin ──────────────────────────────────────────────────────────────

  async findAll() {
    return this.db
      .select()
      .from(features)
      .orderBy(asc(features.sortOrder), asc(features.name));
  }

  /** GET /admin/features and GET /api/feature-matrix both use this shape —
   *  doc §2: "GET /api/admin/features (library + matrix values joined)". */
  async findAllForMatrix() {
    const [allFeatures, allCells] = await Promise.all([
      this.findAll(),
      this.db
        .select({
          id: category_features.id,
          featureId: category_features.featureId,
          categoryId: category_features.categoryId,
          categoryName: project_categories.name,
          categorySlug: project_categories.slug,
          value: category_features.value,
        })
        .from(category_features)
        .innerJoin(
          project_categories,
          eq(category_features.categoryId, project_categories.id),
        )
        .orderBy(asc(project_categories.sortOrder)),
    ]);

    const cellsByFeature = new Map<string, typeof allCells>();
    for (const cell of allCells) {
      const list = cellsByFeature.get(cell.featureId) ?? [];
      list.push(cell);
      cellsByFeature.set(cell.featureId, list);
    }

    return allFeatures.map((feature) => ({
      ...feature,
      cells: cellsByFeature.get(feature.id) ?? [],
    }));
  }

  async findOne(id: string) {
    const [feature] = await this.db
      .select()
      .from(features)
      .where(eq(features.id, id))
      .limit(1);

    if (!feature) {
      throw new NotFoundException(`Feature ${id} not found`);
    }

    const cells = await this.db
      .select({
        id: category_features.id,
        categoryId: category_features.categoryId,
        categoryName: project_categories.name,
        categorySlug: project_categories.slug,
        value: category_features.value,
      })
      .from(category_features)
      .innerJoin(
        project_categories,
        eq(category_features.categoryId, project_categories.id),
      )
      .where(eq(category_features.featureId, id))
      .orderBy(asc(project_categories.sortOrder));

    return { ...feature, cells };
  }

  async create(dto: CreateFeatureDto) {
    await this.assertSlugAvailable(dto.slug);

    const [created] = await this.db.insert(features).values(dto).returning();

    const categories = await this.db
      .select({ id: project_categories.id })
      .from(project_categories);

    if (categories.length > 0) {
      await this.db.insert(category_features).values(
        categories.map((category) => ({
          categoryId: category.id,
          featureId: created.id,
        })),
      );
    }

    return this.findOne(created.id);
  }

  async update(id: string, dto: UpdateFeatureDto) {
    await this.assertExists(id);
    if (dto.slug) await this.assertSlugAvailable(dto.slug, id);

    await this.db
      .update(features)
      .set({ ...dto, updatedAt: new Date() })
      .where(eq(features.id, id));
    return this.findOne(id);
  }

  async remove(id: string) {
    const [deleted] = await this.db
      .delete(features)
      .where(eq(features.id, id))
      .returning({ id: features.id });

    if (!deleted) {
      throw new NotFoundException(`Feature ${id} not found`);
    }
    return { id: deleted.id };
  }

  // ── Matrix cells ───────────────────────────────────────────────────────

  async createCell(dto: CreateCategoryFeatureDto) {
    const [cell] = await this.db
      .insert(category_features)
      .values(dto)
      .returning();
    return cell;
  }

  async updateCell(id: string, dto: UpdateCategoryFeatureDto) {
    const [cell] = await this.db
      .update(category_features)
      .set({ value: dto.value, updatedAt: new Date() })
      .where(eq(category_features.id, id))
      .returning();

    if (!cell) {
      throw new NotFoundException(`Matrix cell ${id} not found`);
    }
    return cell;
  }

  async removeCell(id: string) {
    const [deleted] = await this.db
      .delete(category_features)
      .where(eq(category_features.id, id))
      .returning({ id: category_features.id });

    if (!deleted) {
      throw new NotFoundException(`Matrix cell ${id} not found`);
    }
    return { id: deleted.id };
  }

  // ── Shared ─────────────────────────────────────────────────────────────

  private async assertExists(id: string) {
    const [row] = await this.db
      .select({ id: features.id })
      .from(features)
      .where(eq(features.id, id))
      .limit(1);

    if (!row) {
      throw new NotFoundException(`Feature ${id} not found`);
    }
  }

  /** Doc §2: "validation error if slug-worthy name collides with an
   *  existing feature (surface it as 'did you mean [existing feature]?')".
   *  No fuzzy matching (doc §3 defers automatic similarity detection to a
   *  future version) — this only catches an exact slug collision. */
  private async assertSlugAvailable(slug: string, excludingId?: string) {
    const existing = await this.db
      .select({ id: features.id, name: features.name })
      .from(features)
      .where(eq(features.slug, slug));

    const conflict = existing.find((row) => row.id !== excludingId);
    if (conflict) {
      throw new ConflictException(
        `A feature with slug "${slug}" already exists ("${conflict.name}") — did you mean that one?`,
      );
    }
  }
}
