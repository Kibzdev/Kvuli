import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  TestimonialsService,
  toPublicTestimonial,
} from './testimonials.service';
import { DRIZZLE } from '../database/database.module';

/**
 * Same fake as clients.service.spec.ts / case-studies.service.spec.ts —
 * see either file's comment for why every chained method just returns
 * `this`, resolved via `then`.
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

describe('TestimonialsService', () => {
  let service: TestimonialsService;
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
      providers: [TestimonialsService, { provide: DRIZZLE, useValue: db }],
    }).compile();

    service = module.get(TestimonialsService);
  });

  describe('toPublicTestimonial (doc §5 anonymization substitution)', () => {
    const row = {
      id: 't-1',
      clientId: 'client-1',
      caseStudyId: null,
      authorName: 'Jane Doe',
      authorTitle: 'COO',
      authorPhotoUrl: 'https://cdn/jane.jpg',
      quoteContent: 'Great partner.',
      videoUrl: null,
      videoThumbnailUrl: null,
      anonymizedByline: 'Operations Director, Hospitality Client',
      rating: 5,
      isFeatured: true,
      sortOrder: 0,
      status: 'published' as const,
      createdAt: null,
      updatedAt: null,
    };

    it('leaves real attribution untouched for a public client', () => {
      expect(toPublicTestimonial(row, true)).toMatchObject({
        authorName: 'Jane Doe',
        authorTitle: 'COO',
        authorPhotoUrl: 'https://cdn/jane.jpg',
        anonymized: false,
      });
    });

    it('substitutes the anonymized byline and drops title/photo for a non-public client', () => {
      expect(toPublicTestimonial(row, false)).toMatchObject({
        authorName: 'Operations Director, Hospitality Client',
        authorTitle: null,
        authorPhotoUrl: null,
        anonymized: true,
      });
    });
  });

  describe('findAll (the /admin/testimonials cross-client list)', () => {
    it('joins each row with its client and, when linked, its case study name', async () => {
      const rows = [
        {
          testimonial: { id: 't-1', clientId: 'client-1', caseStudyId: 'cs-1' },
          clientDisplayName: 'Northbound Hospitality Group',
          clientSlug: 'northbound-hospitality-group',
        },
        {
          testimonial: { id: 't-2', clientId: 'client-2', caseStudyId: null },
          clientDisplayName: 'Cosmoeye',
          clientSlug: 'cosmoeye',
        },
      ];
      db.select
        .mockImplementationOnce(() => makeChain(rows)) // testimonials innerJoin clients
        .mockImplementationOnce(() =>
          makeChain([{ id: 'cs-1', projectName: 'Villa Booking Platform' }]),
        ); // case study names

      await expect(service.findAll()).resolves.toEqual([
        {
          id: 't-1',
          clientId: 'client-1',
          caseStudyId: 'cs-1',
          client: {
            id: 'client-1',
            displayName: 'Northbound Hospitality Group',
            slug: 'northbound-hospitality-group',
          },
          caseStudyName: 'Villa Booking Platform',
        },
        {
          id: 't-2',
          clientId: 'client-2',
          caseStudyId: null,
          client: { id: 'client-2', displayName: 'Cosmoeye', slug: 'cosmoeye' },
          caseStudyName: null,
        },
      ]);
    });

    it('skips the case-study lookup entirely when nothing is linked', async () => {
      db.select.mockReturnValue(
        makeChain([
          {
            testimonial: { id: 't-1', clientId: 'client-1', caseStudyId: null },
            clientDisplayName: 'Cosmoeye',
            clientSlug: 'cosmoeye',
          },
        ]),
      );

      await service.findAll();

      expect(db.select).toHaveBeenCalledTimes(1);
    });
  });

  describe('create', () => {
    it('rejects a testimonial with neither quoteContent nor videoUrl', async () => {
      db.select.mockReturnValue(makeChain([{ id: 'client-1' }])); // assertClientExists

      await expect(
        service.create('client-1', { authorName: 'Jane Doe' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(db.insert).not.toHaveBeenCalled();
    });

    it('blocks publish when the client is non-public and no anonymized_byline is set', async () => {
      db.select
        .mockImplementationOnce(() => makeChain([{ id: 'client-1' }])) // assertClientExists
        .mockImplementationOnce(() => makeChain([{ isPublic: false }])); // assertReadyForPublish

      await expect(
        service.create('client-1', {
          authorName: 'Jane Doe',
          quoteContent: 'Great partner.',
          status: 'published',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(db.insert).not.toHaveBeenCalled();
    });

    it('allows publish when the client is non-public but anonymized_byline is set', async () => {
      db.select
        .mockImplementationOnce(() => makeChain([{ id: 'client-1' }])) // assertClientExists
        .mockImplementationOnce(() => makeChain([{ isPublic: false }])); // assertReadyForPublish
      db.insert.mockReturnValue(makeChain([{ id: 'testimonial-1' }]));

      await expect(
        service.create('client-1', {
          authorName: 'Jane Doe',
          quoteContent: 'Great partner.',
          status: 'published',
          anonymizedByline: 'Operations Director, Hospitality Client',
        }),
      ).resolves.toEqual({ id: 'testimonial-1' });
    });

    it('creates a draft testimonial for a non-public client without a byline', async () => {
      db.select.mockReturnValue(makeChain([{ id: 'client-1' }])); // assertClientExists
      db.insert.mockReturnValue(makeChain([{ id: 'testimonial-1' }]));

      await expect(
        service.create('client-1', {
          authorName: 'Jane Doe',
          quoteContent: 'Great partner.',
        }),
      ).resolves.toEqual({ id: 'testimonial-1' });
    });
  });

  describe('update', () => {
    it('rejects clearing both quoteContent and videoUrl with nothing left', async () => {
      db.select.mockReturnValue(
        makeChain([
          {
            id: 't-1',
            clientId: 'client-1',
            quoteContent: 'Great partner.',
            videoUrl: null,
            status: 'draft',
          },
        ]),
      );

      await expect(
        service.update('t-1', { quoteContent: '' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(db.update).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the testimonial does not exist', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(
        service.update('missing-id', { authorName: 'New Name' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('demoteUnprotectedForClient (doc §5/§9)', () => {
    it('sets published, byline-less testimonials for the client back to draft', async () => {
      db.update.mockReturnValue(makeChain([{ id: 't-1' }, { id: 't-2' }]));

      await expect(
        service.demoteUnprotectedForClient('client-1'),
      ).resolves.toEqual([{ id: 't-1' }, { id: 't-2' }]);
      expect(db.update).toHaveBeenCalledTimes(1);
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
      db.delete.mockReturnValue(makeChain([{ id: 'testimonial-1' }]));

      await expect(service.remove('testimonial-1')).resolves.toEqual({
        id: 'testimonial-1',
      });
    });
  });
});
