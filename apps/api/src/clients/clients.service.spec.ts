import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ClientsService } from './clients.service';
import { DRIZZLE } from '../database/database.module';
import { TestimonialsService } from '../testimonials/testimonials.service';

/**
 * Same fake as verticals.service.spec.ts — see that file's comment for why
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

describe('ClientsService', () => {
  let service: ClientsService;
  let db: {
    select: jest.Mock;
    insert: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  let testimonials: { demoteUnprotectedForClient: jest.Mock };

  beforeEach(async () => {
    db = {
      select: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    testimonials = {
      demoteUnprotectedForClient: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientsService,
        { provide: DRIZZLE, useValue: db },
        { provide: TestimonialsService, useValue: testimonials },
      ],
    }).compile();

    service = module.get(ClientsService);
  });

  describe('findAll', () => {
    it('returns every client, ordered', async () => {
      const rows = [{ id: 'a' }, { id: 'b' }];
      db.select.mockReturnValue(makeChain(rows));

      await expect(service.findAll()).resolves.toBe(rows);
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException when the client does not exist', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(service.findOne('missing-id')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('returns the client', async () => {
      const client = {
        id: 'client-1',
        displayName: 'Northbound Hospitality Group',
      };
      db.select.mockReturnValue(makeChain([client]));

      await expect(service.findOne('client-1')).resolves.toEqual(client);
    });
  });

  describe('create', () => {
    it('inserts the client', async () => {
      const created = {
        id: 'client-1',
        displayName: 'Northbound Hospitality Group',
      };
      db.insert.mockReturnValue(makeChain([created]));

      await expect(
        service.create({
          displayName: 'Northbound Hospitality Group',
          slug: 'northbound-hospitality-group',
        }),
      ).resolves.toEqual(created);
    });
  });

  describe('update', () => {
    it('throws NotFoundException when the client does not exist', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(
        service.update('missing-id', { displayName: 'New Name' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(db.update).not.toHaveBeenCalled();
    });

    it('updates the row and returns the refreshed client', async () => {
      db.select.mockReturnValue(makeChain([{ id: 'client-1' }])); // findOne (before-state)
      db.update.mockReturnValue(
        makeChain([{ id: 'client-1', displayName: 'New Name' }]),
      );

      const result = await service.update('client-1', {
        displayName: 'New Name',
      });

      expect(db.update).toHaveBeenCalledTimes(1);
      expect(result).toMatchObject({ displayName: 'New Name' });
      expect(testimonials.demoteUnprotectedForClient).not.toHaveBeenCalled();
    });

    // Doc §5/§9 ("TESTIMONIAL INFORMATION ARCHITECTURE.md"): flipping
    // is_public true → false has to re-check every published testimonial
    // for this client, not just ones touched by this same request.
    it('demotes unprotected testimonials when is_public flips true → false', async () => {
      db.select.mockReturnValue(
        makeChain([{ id: 'client-1', isPublic: true }]),
      ); // findOne (before-state)
      db.update.mockReturnValue(
        makeChain([{ id: 'client-1', isPublic: false }]),
      );

      await service.update('client-1', { isPublic: false });

      expect(testimonials.demoteUnprotectedForClient).toHaveBeenCalledWith(
        'client-1',
      );
    });

    it('does not demote testimonials when is_public flips false → true', async () => {
      db.select.mockReturnValue(
        makeChain([{ id: 'client-1', isPublic: false }]),
      ); // findOne (before-state)
      db.update.mockReturnValue(
        makeChain([{ id: 'client-1', isPublic: true }]),
      );

      await service.update('client-1', { isPublic: true });

      expect(testimonials.demoteUnprotectedForClient).not.toHaveBeenCalled();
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
      db.delete.mockReturnValue(makeChain([{ id: 'client-1' }]));

      await expect(service.remove('client-1')).resolves.toEqual({
        id: 'client-1',
      });
    });
  });

  describe('findPublished', () => {
    it('returns only public clients with a logo set', async () => {
      const rows = [
        { id: 'client-1', isPublic: true, avatarUrl: 'https://cdn/logo.png' },
      ];
      db.select.mockReturnValue(makeChain(rows));

      await expect(service.findPublished()).resolves.toBe(rows);
    });
  });
});
