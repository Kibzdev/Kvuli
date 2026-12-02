import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { FeaturesService } from './features.service';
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
  innerJoin: jest.Mock;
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
    'innerJoin',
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

describe('FeaturesService', () => {
  let service: FeaturesService;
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
      providers: [FeaturesService, { provide: DRIZZLE, useValue: db }],
    }).compile();

    service = module.get(FeaturesService);
  });

  describe('findAll', () => {
    it('returns every feature, ordered', async () => {
      const rows = [{ id: 'a' }, { id: 'b' }];
      db.select.mockReturnValue(makeChain(rows));

      await expect(service.findAll()).resolves.toBe(rows);
    });
  });

  describe('findAllForMatrix', () => {
    it('groups each feature with its 4 category cells', async () => {
      const featureRows = [{ id: 'feat-1', name: 'Real-time booking sync' }];
      const cellRows = [
        {
          id: 'cell-1',
          featureId: 'feat-1',
          categoryId: 'cat-1',
          categoryName: 'Marketplace/Directory',
          categorySlug: 'marketplace-directory',
          value: 'core',
        },
        {
          id: 'cell-2',
          featureId: 'feat-1',
          categoryId: 'cat-2',
          categoryName: 'Booking & Transaction',
          categorySlug: 'booking-transaction',
          value: 'optional',
        },
      ];

      db.select
        .mockImplementationOnce(() => makeChain(featureRows)) // findAll
        .mockImplementationOnce(() => makeChain(cellRows)); // cells

      await expect(service.findAllForMatrix()).resolves.toEqual([
        { ...featureRows[0], cells: cellRows },
      ]);
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException when the feature does not exist', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(service.findOne('missing-id')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('assembles the feature with its matrix cells', async () => {
      const feature = { id: 'feat-1', name: 'Real-time booking sync' };
      const cells = [
        {
          id: 'cell-1',
          categoryId: 'cat-1',
          categoryName: 'Marketplace/Directory',
          categorySlug: 'marketplace-directory',
          value: 'na',
        },
      ];

      db.select
        .mockImplementationOnce(() => makeChain([feature]))
        .mockImplementationOnce(() => makeChain(cells));

      await expect(service.findOne('feat-1')).resolves.toEqual({
        ...feature,
        cells,
      });
    });
  });

  describe('create', () => {
    it('rejects a slug that already exists, naming the conflicting feature', async () => {
      db.select.mockReturnValue(
        makeChain([{ id: 'feat-existing', name: 'Real-time booking sync' }]),
      );

      await expect(
        service.create({
          name: 'Realtime Booking Sync',
          slug: 'real-time-booking-sync',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(db.insert).not.toHaveBeenCalled();
    });

    it('inserts the feature, then one category_features cell per existing category', async () => {
      const created = {
        id: 'feat-1',
        name: 'Real-time booking sync',
        slug: 'real-time-booking-sync',
      };
      db.select
        .mockImplementationOnce(() => makeChain([])) // assertSlugAvailable
        .mockImplementationOnce(() =>
          makeChain([{ id: 'cat-1' }, { id: 'cat-2' }]),
        ) // project_categories
        .mockImplementationOnce(() => makeChain([created])) // findOne's feature select
        .mockImplementationOnce(() => makeChain([])); // findOne's cells select
      db.insert.mockReturnValue(makeChain([created]));

      const result = await service.create({
        name: 'Real-time booking sync',
        slug: 'real-time-booking-sync',
      });

      // 1 features insert + 1 category_features insert (batched for both categories)
      expect(db.insert).toHaveBeenCalledTimes(2);
      expect(result).toMatchObject({ id: 'feat-1' });
    });

    it('skips the category_features insert when no categories exist yet', async () => {
      const created = { id: 'feat-1', name: 'Real-time booking sync' };
      db.select
        .mockImplementationOnce(() => makeChain([]))
        .mockImplementationOnce(() => makeChain([]))
        .mockImplementationOnce(() => makeChain([created]))
        .mockImplementationOnce(() => makeChain([]));
      db.insert.mockReturnValue(makeChain([created]));

      await service.create({
        name: 'Real-time booking sync',
        slug: 'real-time-booking-sync',
      });

      expect(db.insert).toHaveBeenCalledTimes(1);
    });
  });

  describe('update', () => {
    it('throws NotFoundException when the feature does not exist', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(
        service.update('missing-id', { name: 'New Name' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(db.update).not.toHaveBeenCalled();
    });

    it('updates the row and returns the refreshed feature', async () => {
      db.select
        .mockImplementationOnce(() => makeChain([{ id: 'feat-1' }])) // assertExists
        .mockImplementationOnce(() =>
          makeChain([{ id: 'feat-1', name: 'New Name' }]),
        ) // findOne
        .mockImplementationOnce(() => makeChain([])); // cells
      db.update.mockReturnValue(makeChain(undefined));

      const result = await service.update('feat-1', { name: 'New Name' });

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
      db.delete.mockReturnValue(makeChain([{ id: 'feat-1' }]));

      await expect(service.remove('feat-1')).resolves.toEqual({ id: 'feat-1' });
    });
  });

  describe('matrix cells', () => {
    it('createCell inserts a cell', async () => {
      const cell = {
        id: 'cell-1',
        categoryId: 'cat-1',
        featureId: 'feat-1',
        value: 'na',
      };
      db.insert.mockReturnValue(makeChain([cell]));

      await expect(
        service.createCell({ categoryId: 'cat-1', featureId: 'feat-1' }),
      ).resolves.toEqual(cell);
    });

    it('updateCell throws NotFoundException when the cell does not exist', async () => {
      db.update.mockReturnValue(makeChain([]));

      await expect(
        service.updateCell('missing-cell', { value: 'core' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('updateCell updates the value', async () => {
      const cell = { id: 'cell-1', value: 'core' };
      db.update.mockReturnValue(makeChain([cell]));

      await expect(
        service.updateCell('cell-1', { value: 'core' }),
      ).resolves.toEqual(cell);
    });

    it('removeCell throws NotFoundException when the cell does not exist', async () => {
      db.delete.mockReturnValue(makeChain([]));

      await expect(service.removeCell('missing-cell')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('removeCell returns the deleted id', async () => {
      db.delete.mockReturnValue(makeChain([{ id: 'cell-1' }]));

      await expect(service.removeCell('cell-1')).resolves.toEqual({
        id: 'cell-1',
      });
    });
  });
});
