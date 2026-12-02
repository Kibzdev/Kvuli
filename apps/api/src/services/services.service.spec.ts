import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ServicesService } from './services.service';
import { DRIZZLE } from '../database/database.module';

/**
 * Same fake as case-studies.service.spec.ts — see that file's comment for
 * why every chained method just returns `this`, resolved via `then`.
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
  onConflictDoNothing: jest.Mock;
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
  chain.onConflictDoNothing = jest.fn(() => Promise.resolve(result));
  chain.then = (
    onResolve: (v: unknown) => unknown,
    onReject?: (e: unknown) => unknown,
  ) => Promise.resolve(result).then(onResolve, onReject);
  chain.catch = (onReject: (e: unknown) => unknown) =>
    Promise.resolve(result).catch(onReject);
  return chain;
}

describe('ServicesService', () => {
  let service: ServicesService;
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
      providers: [ServicesService, { provide: DRIZZLE, useValue: db }],
    }).compile();

    service = module.get(ServicesService);
  });

  describe('findAll', () => {
    it('returns every service, ordered', async () => {
      const rows = [{ id: 'a' }, { id: 'b' }];
      db.select.mockReturnValue(makeChain(rows));

      await expect(service.findAll()).resolves.toBe(rows);
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException when the service does not exist', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(service.findOne('missing-id')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('assembles the service with its technologies and linked case studies', async () => {
      const svc = { id: 'svc-1', name: 'Web Development', status: 'draft' };
      const technologies = [{ id: 'tech-1', name: 'Next.js', slug: 'nextjs' }];
      const caseStudies = [
        {
          id: 'cs-1',
          projectName: 'Northbound Villas',
          slug: 'northbound-villas',
        },
      ];

      db.select
        .mockImplementationOnce(() => makeChain([svc]))
        .mockImplementationOnce(() => makeChain(technologies))
        .mockImplementationOnce(() => makeChain(caseStudies));

      await expect(service.findOne('svc-1')).resolves.toEqual({
        ...svc,
        technologies,
        caseStudies,
      });
    });
  });

  describe('create', () => {
    it('inserts the service, then attaches technologies if provided', async () => {
      const created = { id: 'svc-1', name: 'Web Development', status: 'draft' };
      db.insert.mockReturnValue(makeChain([created]));
      db.select
        .mockImplementationOnce(() => makeChain([created]))
        .mockReturnValue(makeChain([]));

      const result = await service.create({
        name: 'Web Development',
        slug: 'web-development',
        techStackItemIds: ['tech-1'],
      });

      // 1 services insert + 1 service_technologies insert
      expect(db.insert).toHaveBeenCalledTimes(2);
      expect(result).toMatchObject({ id: 'svc-1' });
    });

    it('only inserts the service when no technologies are provided', async () => {
      const created = {
        id: 'svc-2',
        name: 'Business Analysis',
        status: 'draft',
      };
      db.insert.mockReturnValue(makeChain([created]));
      db.select
        .mockImplementationOnce(() => makeChain([created]))
        .mockReturnValue(makeChain([]));

      await service.create({
        name: 'Business Analysis',
        slug: 'business-analysis',
      });

      expect(db.insert).toHaveBeenCalledTimes(1);
    });
  });

  describe('update', () => {
    it('throws NotFoundException when the service does not exist', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(
        service.update('missing-id', { name: 'New Name' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(db.update).not.toHaveBeenCalled();
    });

    it('updates the row and returns the refreshed service', async () => {
      db.select
        .mockImplementationOnce(() => makeChain([{ id: 'svc-1' }])) // assertExists
        .mockImplementationOnce(() =>
          makeChain([{ id: 'svc-1', name: 'New Name' }]),
        ) // findOne
        .mockImplementationOnce(() => makeChain([]))
        .mockImplementationOnce(() => makeChain([]));
      db.update.mockReturnValue(makeChain(undefined));

      const result = await service.update('svc-1', { name: 'New Name' });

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
      db.delete.mockReturnValue(makeChain([{ id: 'svc-1' }]));

      await expect(service.remove('svc-1')).resolves.toEqual({ id: 'svc-1' });
    });
  });

  describe('technologies', () => {
    it('attachTechnology checks the service exists, then inserts idempotently', async () => {
      db.select.mockReturnValue(makeChain([{ id: 'svc-1' }]));
      db.insert.mockReturnValue(makeChain(undefined));

      await expect(
        service.attachTechnology('svc-1', 'tech-1'),
      ).resolves.toEqual({
        serviceId: 'svc-1',
        techStackItemId: 'tech-1',
      });
      expect(db.insert).toHaveBeenCalledTimes(1);
    });

    it('detachTechnology deletes without requiring the row to have existed', async () => {
      db.delete.mockReturnValue(makeChain(undefined));

      await expect(
        service.detachTechnology('svc-1', 'tech-1'),
      ).resolves.toEqual({
        serviceId: 'svc-1',
        techStackItemId: 'tech-1',
      });
    });
  });

  describe('public reads', () => {
    it('findPublished returns only published services', async () => {
      const rows = [{ id: 'svc-1', status: 'published' }];
      db.select.mockReturnValue(makeChain(rows));

      await expect(service.findPublished()).resolves.toBe(rows);
    });

    it('findPublishedBySlug throws NotFoundException when missing', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(
        service.findPublishedBySlug('missing-slug'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('findPublishedBySlug assembles the service with technologies and published case studies', async () => {
      const svc = { id: 'svc-1', slug: 'web-development', status: 'published' };
      const technologies = [{ id: 'tech-1', name: 'Next.js', slug: 'nextjs' }];
      const caseStudies = [
        {
          id: 'cs-1',
          projectName: 'Northbound Villas',
          slug: 'northbound-villas',
        },
      ];

      db.select
        .mockImplementationOnce(() => makeChain([svc]))
        .mockImplementationOnce(() => makeChain(technologies))
        .mockImplementationOnce(() => makeChain(caseStudies));

      await expect(
        service.findPublishedBySlug('web-development'),
      ).resolves.toEqual({
        ...svc,
        technologies,
        caseStudies,
      });
    });
  });
});
