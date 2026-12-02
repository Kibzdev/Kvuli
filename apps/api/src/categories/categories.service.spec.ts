import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesService } from './categories.service';
import { DRIZZLE } from '../database/database.module';

/**
 * Same fake as services.service.spec.ts — see that file's comment for why
 * every chained method just returns `this`, resolved via `then`.
 */
interface QueryChain {
  from: jest.Mock;
  where: jest.Mock;
  orderBy: jest.Mock;
  limit: jest.Mock;
  values: jest.Mock;
  set: jest.Mock;
  returning: jest.Mock;
  then: (
    onResolve: (v: unknown) => unknown,
    onReject?: (e: unknown) => unknown,
  ) => Promise<unknown>;
  catch: (onReject: (e: unknown) => unknown) => Promise<unknown>;
}

function makeChain(result: unknown): QueryChain {
  const chain = {} as QueryChain;
  const passthrough = [
    'from',
    'where',
    'orderBy',
    'limit',
    'values',
    'set',
  ] as const;
  for (const method of passthrough) {
    chain[method] = jest.fn(() => chain);
  }
  chain.returning = jest.fn(() => Promise.resolve(result));
  chain.then = (
    onResolve: (v: unknown) => unknown,
    onReject?: (e: unknown) => unknown,
  ) => Promise.resolve(result).then(onResolve, onReject);
  chain.catch = (onReject: (e: unknown) => unknown) =>
    Promise.resolve(result).catch(onReject);
  return chain;
}

describe('CategoriesService', () => {
  let service: CategoriesService;
  let db: {
    select: jest.Mock;
    insert: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };

  beforeEach(async () => {
    db = {
      select: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [CategoriesService, { provide: DRIZZLE, useValue: db }],
    }).compile();

    service = module.get(CategoriesService);
  });

  describe('findAll', () => {
    it('returns every category, ordered', async () => {
      const rows = [{ id: 'a' }, { id: 'b' }];
      db.select.mockReturnValue(makeChain(rows));

      await expect(service.findAll()).resolves.toBe(rows);
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException when the category does not exist', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(service.findOne('missing-id')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('assembles the category with its tags and components', async () => {
      const category = {
        id: 'cat-1',
        name: 'Marketplace/Directory',
        status: 'draft',
      };
      const tags = [{ id: 'tag-1', label: 'Multi-vendor' }];
      const components = [
        { id: 'comp-1', group: 'core', label: 'Vendor onboarding' },
      ];

      db.select
        .mockImplementationOnce(() => makeChain([category]))
        .mockImplementationOnce(() => makeChain(tags))
        .mockImplementationOnce(() => makeChain(components));

      await expect(service.findOne('cat-1')).resolves.toEqual({
        ...category,
        tags,
        components,
      });
    });
  });

  describe('create', () => {
    it('inserts the category, then its nested tags/components if provided', async () => {
      const created = {
        id: 'cat-1',
        name: 'Marketplace/Directory',
        status: 'draft',
      };
      db.insert.mockReturnValue(makeChain([created]));
      db.select
        .mockImplementationOnce(() => makeChain([created]))
        .mockReturnValue(makeChain([]));

      const result = await service.create({
        name: 'Marketplace/Directory',
        slug: 'marketplace-directory',
        tags: [{ label: 'Multi-vendor' }],
        components: [{ group: 'core', label: 'Vendor onboarding' }],
      });

      // 1 project_categories insert + 1 tags insert + 1 components insert
      expect(db.insert).toHaveBeenCalledTimes(3);
      expect(result).toMatchObject({ id: 'cat-1' });
    });

    it('only inserts the category when no tags/components are provided', async () => {
      const created = {
        id: 'cat-2',
        name: 'Booking & Transaction',
        status: 'draft',
      };
      db.insert.mockReturnValue(makeChain([created]));
      db.select
        .mockImplementationOnce(() => makeChain([created]))
        .mockReturnValue(makeChain([]));

      await service.create({
        name: 'Booking & Transaction',
        slug: 'booking-transaction',
      });

      expect(db.insert).toHaveBeenCalledTimes(1);
    });
  });

  describe('update', () => {
    it('throws NotFoundException when the category does not exist', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(
        service.update('missing-id', { name: 'New Name' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(db.update).not.toHaveBeenCalled();
    });

    it('updates the row and returns the refreshed category', async () => {
      db.select
        .mockImplementationOnce(() => makeChain([{ id: 'cat-1' }])) // assertExists
        .mockImplementationOnce(() =>
          makeChain([{ id: 'cat-1', name: 'New Name' }]),
        ) // findOne
        .mockImplementationOnce(() => makeChain([]))
        .mockImplementationOnce(() => makeChain([]));
      db.update.mockReturnValue(makeChain(undefined));

      const result = await service.update('cat-1', { name: 'New Name' });

      expect(db.update).toHaveBeenCalledTimes(1);
      expect(result).toMatchObject({ name: 'New Name' });
    });
  });

  describe('remove', () => {
    it('throws NotFoundException when nothing was deleted', async () => {
      db.delete.mockReturnValue(makeChain([]));

      await expect(service.remove('missing-id')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('returns the deleted id', async () => {
      db.delete.mockReturnValue(makeChain([{ id: 'cat-1' }]));

      await expect(service.remove('cat-1')).resolves.toEqual({ id: 'cat-1' });
    });
  });

  describe('tags', () => {
    it('addTag checks the category exists, then inserts the tag', async () => {
      db.select.mockReturnValue(makeChain([{ id: 'cat-1' }]));
      db.insert.mockReturnValue(
        makeChain([{ id: 'tag-1', label: 'Multi-vendor' }]),
      );

      await expect(
        service.addTag('cat-1', { label: 'Multi-vendor' }),
      ).resolves.toEqual({ id: 'tag-1', label: 'Multi-vendor' });
    });

    it('updateTag throws NotFoundException when the tag does not belong to the category', async () => {
      db.update.mockReturnValue(makeChain([]));

      await expect(
        service.updateTag('cat-1', 'missing-tag', { label: 'x' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('removeTag deletes without requiring the row to have existed', async () => {
      db.delete.mockReturnValue(makeChain(undefined));

      await expect(service.removeTag('cat-1', 'tag-1')).resolves.toEqual({
        id: 'tag-1',
      });
    });
  });

  describe('components', () => {
    it('addComponent checks the category exists, then inserts the component', async () => {
      db.select.mockReturnValue(makeChain([{ id: 'cat-1' }]));
      db.insert.mockReturnValue(
        makeChain([
          { id: 'comp-1', group: 'core', label: 'Vendor onboarding' },
        ]),
      );

      await expect(
        service.addComponent('cat-1', {
          group: 'core',
          label: 'Vendor onboarding',
        }),
      ).resolves.toEqual({
        id: 'comp-1',
        group: 'core',
        label: 'Vendor onboarding',
      });
    });

    it('updateComponent throws NotFoundException when the component does not belong to the category', async () => {
      db.update.mockReturnValue(makeChain([]));

      await expect(
        service.updateComponent('cat-1', 'missing-comp', { label: 'x' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('removeComponent deletes without requiring the row to have existed', async () => {
      db.delete.mockReturnValue(makeChain(undefined));

      await expect(service.removeComponent('cat-1', 'comp-1')).resolves.toEqual(
        {
          id: 'comp-1',
        },
      );
    });
  });

  describe('public reads', () => {
    it('findPublished returns only published categories', async () => {
      const rows = [{ id: 'cat-1', status: 'published' }];
      db.select.mockReturnValue(makeChain(rows));

      await expect(service.findPublished()).resolves.toBe(rows);
    });

    it('findPublishedBySlug throws NotFoundException when missing', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(
        service.findPublishedBySlug('missing-slug'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('findPublishedBySlug assembles the category with tags and components', async () => {
      const category = {
        id: 'cat-1',
        slug: 'marketplace-directory',
        status: 'published',
      };
      const tags = [{ id: 'tag-1', label: 'Multi-vendor' }];
      const components = [
        { id: 'comp-1', group: 'core', label: 'Vendor onboarding' },
      ];

      db.select
        .mockImplementationOnce(() => makeChain([category]))
        .mockImplementationOnce(() => makeChain(tags))
        .mockImplementationOnce(() => makeChain(components));

      await expect(
        service.findPublishedBySlug('marketplace-directory'),
      ).resolves.toEqual({ ...category, tags, components });
    });
  });
});
