import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { VerticalsService } from './verticals.service';
import { DRIZZLE } from '../database/database.module';

/**
 * Same fake as tech-stack-items.service.spec.ts — every chained method
 * returns `this`, resolved via `then`/`returning`.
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
  return chain;
}

describe('VerticalsService', () => {
  let service: VerticalsService;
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
      providers: [VerticalsService, { provide: DRIZZLE, useValue: db }],
    }).compile();

    service = module.get(VerticalsService);
  });

  it('findAll returns every vertical, ordered', async () => {
    const rows = [{ id: 'a' }, { id: 'b' }];
    db.select.mockReturnValue(makeChain(rows));

    await expect(service.findAll()).resolves.toBe(rows);
  });

  describe('findOne', () => {
    it('throws NotFoundException when missing', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(service.findOne('missing-id')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('returns the vertical', async () => {
      db.select.mockReturnValue(
        makeChain([{ id: 'vert-1', name: 'Hospitality' }]),
      );

      await expect(service.findOne('vert-1')).resolves.toEqual({
        id: 'vert-1',
        name: 'Hospitality',
      });
    });
  });

  it('create inserts and returns the row', async () => {
    const created = {
      id: 'vert-1',
      name: 'Hospitality',
      icon: '🏨',
      examples: 'hotels, villas',
    };
    db.insert.mockReturnValue(makeChain([created]));

    await expect(
      service.create({
        name: 'Hospitality',
        icon: '🏨',
        examples: 'hotels, villas',
      }),
    ).resolves.toEqual(created);
  });

  describe('update', () => {
    it('throws NotFoundException when missing', async () => {
      db.update.mockReturnValue(makeChain([]));

      await expect(
        service.update('missing-id', { name: 'New Name' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('updates and returns the row', async () => {
      db.update.mockReturnValue(
        makeChain([{ id: 'vert-1', name: 'New Name' }]),
      );

      await expect(
        service.update('vert-1', { name: 'New Name' }),
      ).resolves.toEqual({
        id: 'vert-1',
        name: 'New Name',
      });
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
      db.delete.mockReturnValue(makeChain([{ id: 'vert-1' }]));

      await expect(service.remove('vert-1')).resolves.toEqual({ id: 'vert-1' });
    });
  });
});
