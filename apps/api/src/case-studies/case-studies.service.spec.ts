import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { CaseStudiesService } from './case-studies.service';
import { DRIZZLE } from '../database/database.module';
import { FeaturesService } from '../features/features.service';
import { TestimonialsService } from '../testimonials/testimonials.service';

/**
 * Drizzle's query builders are "thenable" — each chained call (`.from()`,
 * `.where()`, `.returning()`, ...) returns the same object, and `await`ing
 * it anywhere in the chain resolves to the query result. This fake mirrors
 * that: every method returns `this`, and `then`/`catch` resolve to whatever
 * `result` was configured for that call.
 */
interface QueryChain {
  from: jest.Mock;
  where: jest.Mock;
  orderBy: jest.Mock;
  limit: jest.Mock;
  innerJoin: jest.Mock;
  leftJoin: jest.Mock;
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
    'leftJoin',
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

describe('CaseStudiesService', () => {
  let service: CaseStudiesService;
  let db: {
    select: jest.Mock;
    insert: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
  };
  let createFeatureMock: jest.Mock;
  let testimonialsService: jest.Mocked<TestimonialsService>;

  beforeEach(async () => {
    db = {
      select: jest.fn(),
      insert: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    createFeatureMock = jest.fn();
    const featuresServiceMock: Partial<jest.Mocked<FeaturesService>> = {
      create: createFeatureMock,
    };
    const testimonialsServiceMock: Partial<jest.Mocked<TestimonialsService>> = {
      findPublishedForCaseStudy: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CaseStudiesService,
        { provide: DRIZZLE, useValue: db },
        { provide: FeaturesService, useValue: featuresServiceMock },
        { provide: TestimonialsService, useValue: testimonialsServiceMock },
      ],
    }).compile();

    service = module.get(CaseStudiesService);
    testimonialsService = module.get(TestimonialsService);
  });

  describe('findAll', () => {
    it('returns every case study, ordered', async () => {
      const rows = [{ id: 'a' }, { id: 'b' }];
      db.select.mockReturnValue(makeChain(rows));

      await expect(service.findAll()).resolves.toBe(rows);
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException when the case study does not exist', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(service.findOne('missing-id')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('assembles the case study with its nested resources, including the linked library feature', async () => {
      const caseStudy = {
        id: 'cs-1',
        projectName: 'Northbound Villas',
        status: 'draft',
      };
      const images = [{ id: 'img-1', url: 'https://cdn/example.png' }];
      // featuresFor's leftJoin select — one library-linked row, one custom row.
      const featureRows = [
        {
          id: 'row-1',
          caseStudyId: 'cs-1',
          featureId: 'feat-1',
          customName: null,
          descriptionOverride: null,
          isHeadline: true,
          sortOrder: 0,
          createdAt: null,
          updatedAt: null,
          featureName: 'Real-time booking sync',
          featureSlug: 'real-time-booking-sync',
          featureGroup: 'Booking',
          featureSeoTitle: 'Real-time Booking Sync — Kvuli',
        },
        {
          id: 'row-2',
          caseStudyId: 'cs-1',
          featureId: null,
          customName: 'Custom loyalty tier logic',
          descriptionOverride: null,
          isHeadline: false,
          sortOrder: 1,
          createdAt: null,
          updatedAt: null,
          featureName: null,
          featureSlug: null,
          featureGroup: null,
          featureSeoTitle: null,
        },
      ];
      const tags = [
        { id: 'tag-1', name: 'Web Development', slug: 'web-development' },
      ];
      const technologies = [{ id: 'tech-1', name: 'Next.js', slug: 'nextjs' }];
      const linkedServices = [
        { id: 'svc-1', name: 'Web Development', slug: 'web-development' },
      ];

      db.select
        .mockImplementationOnce(() => makeChain([caseStudy]))
        .mockImplementationOnce(() => makeChain(images))
        .mockImplementationOnce(() => makeChain(featureRows))
        .mockImplementationOnce(() => makeChain(tags))
        .mockImplementationOnce(() => makeChain(technologies))
        .mockImplementationOnce(() => makeChain(linkedServices));

      await expect(service.findOne('cs-1')).resolves.toEqual({
        ...caseStudy,
        images,
        features: [
          {
            id: 'row-1',
            caseStudyId: 'cs-1',
            featureId: 'feat-1',
            customName: null,
            descriptionOverride: null,
            isHeadline: true,
            sortOrder: 0,
            createdAt: null,
            updatedAt: null,
            feature: {
              id: 'feat-1',
              name: 'Real-time booking sync',
              slug: 'real-time-booking-sync',
              group: 'Booking',
              seoTitle: 'Real-time Booking Sync — Kvuli',
            },
          },
          {
            id: 'row-2',
            caseStudyId: 'cs-1',
            featureId: null,
            customName: 'Custom loyalty tier logic',
            descriptionOverride: null,
            isHeadline: false,
            sortOrder: 1,
            createdAt: null,
            updatedAt: null,
            feature: null,
          },
        ],
        serviceTags: tags,
        technologies,
        services: linkedServices,
      });
    });
  });

  describe('create', () => {
    it('inserts the case study, then every nested resource that was provided', async () => {
      const created = {
        id: 'cs-1',
        projectName: 'Northbound Villas',
        status: 'draft',
      };
      db.insert.mockReturnValue(makeChain([created]));
      // findOne(created.id) runs at the end of create() — the existence
      // lookup must resolve to the row, the 4 nested selects can be empty.
      db.select
        .mockImplementationOnce(() => makeChain([created]))
        .mockReturnValue(makeChain([]));

      const result = await service.create({
        projectName: 'Northbound Villas',
        slug: 'northbound-villas',
        images: [{ url: 'https://cdn/example.png' }],
        features: [{ customName: 'Real-time booking sync' }],
        serviceTagIds: ['tag-1'],
        techStackItemIds: ['tech-1'],
        serviceIds: ['svc-1'],
      });

      // 1 case_studies insert + images + features + tags + technologies + services
      expect(db.insert).toHaveBeenCalledTimes(6);
      expect(result).toMatchObject({ id: 'cs-1' });
    });

    it('only inserts the case study when no nested resources are provided', async () => {
      const created = {
        id: 'cs-2',
        projectName: 'Solo Project',
        status: 'draft',
      };
      db.insert.mockReturnValue(makeChain([created]));
      db.select
        .mockImplementationOnce(() => makeChain([created]))
        .mockReturnValue(makeChain([]));

      await service.create({
        projectName: 'Solo Project',
        slug: 'solo-project',
      });

      expect(db.insert).toHaveBeenCalledTimes(1);
    });

    it('stamps publishedAt when created directly as published', async () => {
      const created = { id: 'cs-3', status: 'published' };
      const insertChain = makeChain([created]);
      db.insert.mockReturnValue(insertChain);
      db.select
        .mockImplementationOnce(() => makeChain([created]))
        .mockReturnValue(makeChain([]));

      await service.create({
        projectName: 'Live Project',
        slug: 'live-project',
        status: 'published',
      });

      const calls = insertChain.values.mock.calls as unknown[][];
      const insertedValues = calls[0][0] as { publishedAt?: unknown };
      expect(insertedValues.publishedAt).toBeInstanceOf(Date);
    });

    it('rejects publishing with a library-linked feature that has no seo_title, before inserting anything', async () => {
      db.select.mockReturnValue(
        makeChain([
          { id: 'feat-1', name: 'Real-time booking sync', seoTitle: null },
        ]),
      );

      await expect(
        service.create({
          projectName: 'Live Project',
          slug: 'live-project',
          status: 'published',
          features: [{ featureId: 'feat-1' }],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(db.insert).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('throws NotFoundException when the case study does not exist', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(
        service.update('missing-id', { projectName: 'New Name' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(db.update).not.toHaveBeenCalled();
    });

    it('updates the row and returns the refreshed case study', async () => {
      db.select
        .mockImplementationOnce(() => makeChain([{ id: 'cs-1' }])) // assertExists
        .mockImplementationOnce(() =>
          makeChain([{ id: 'cs-1', projectName: 'New Name' }]),
        ) // findOne
        .mockImplementationOnce(() => makeChain([]))
        .mockImplementationOnce(() => makeChain([]))
        .mockImplementationOnce(() => makeChain([]))
        .mockImplementationOnce(() => makeChain([]))
        .mockImplementationOnce(() => makeChain([]));
      db.update.mockReturnValue(makeChain(undefined));

      const result = await service.update('cs-1', { projectName: 'New Name' });

      expect(db.update).toHaveBeenCalledTimes(1);
      expect(result).toMatchObject({ projectName: 'New Name' });
    });

    it('rejects publishing when an already-linked feature has no seo_title', async () => {
      db.select
        .mockImplementationOnce(() => makeChain([{ id: 'cs-1' }])) // assertExists
        .mockImplementationOnce(() => makeChain([{ featureId: 'feat-1' }])) // linked case_study_features
        .mockImplementationOnce(() =>
          makeChain([
            { id: 'feat-1', name: 'Real-time booking sync', seoTitle: null },
          ]),
        ); // features lookup

      await expect(
        service.update('cs-1', { status: 'published' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(db.update).not.toHaveBeenCalled();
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
      db.delete.mockReturnValue(makeChain([{ id: 'cs-1' }]));

      await expect(service.remove('cs-1')).resolves.toEqual({ id: 'cs-1' });
    });
  });

  describe('features', () => {
    it('addFeature rejects a row with neither featureId nor customName', async () => {
      db.select.mockReturnValue(makeChain([{ status: 'draft' }])); // getStatus

      await expect(service.addFeature('cs-1', {})).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(db.insert).not.toHaveBeenCalled();
    });

    it('addFeature inserts a custom-name row on a draft case study without checking seo_title', async () => {
      db.select.mockReturnValue(makeChain([{ status: 'draft' }])); // getStatus
      db.insert.mockReturnValue(
        makeChain([{ id: 'row-1', customName: 'Fast search' }]),
      );

      await expect(
        service.addFeature('cs-1', { customName: 'Fast search' }),
      ).resolves.toMatchObject({ customName: 'Fast search' });
    });

    it('addFeature rejects a library-linked row on a published case study when seo_title is missing', async () => {
      db.select
        .mockImplementationOnce(() => makeChain([{ status: 'published' }])) // getStatus
        .mockImplementationOnce(() =>
          makeChain([
            { id: 'feat-1', name: 'Real-time booking sync', seoTitle: null },
          ]),
        ); // features lookup

      await expect(
        service.addFeature('cs-1', { featureId: 'feat-1' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(db.insert).not.toHaveBeenCalled();
    });

    it('updateFeature throws NotFoundException when the row does not belong to the case study', async () => {
      db.update.mockReturnValue(makeChain([]));

      await expect(
        service.updateFeature('cs-1', 'missing-row', { customName: 'x' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('removeFeature deletes without requiring the row to have existed', async () => {
      db.delete.mockReturnValue(makeChain(undefined));

      await expect(service.removeFeature('cs-1', 'row-1')).resolves.toEqual({
        id: 'row-1',
      });
    });

    it('promoteFeature creates a library feature via FeaturesService and links this row to it', async () => {
      db.select.mockImplementationOnce(() => makeChain([{ id: 'row-1' }])); // row lookup
      db.select.mockImplementationOnce(() => makeChain([{ status: 'draft' }])); // getStatus
      createFeatureMock.mockResolvedValue({
        id: 'feat-new',
        name: 'Fast search',
        slug: 'fast-search',
      });
      db.update.mockReturnValue(
        makeChain([{ id: 'row-1', featureId: 'feat-new', customName: null }]),
      );

      const result = await service.promoteFeature('cs-1', 'row-1', {
        name: 'Fast search',
        slug: 'fast-search',
      });

      expect(createFeatureMock).toHaveBeenCalledWith({
        name: 'Fast search',
        slug: 'fast-search',
      });
      expect(result).toMatchObject({ featureId: 'feat-new', customName: null });
    });

    it('promoteFeature throws NotFoundException when the row does not belong to the case study', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(
        service.promoteFeature('cs-1', 'missing-row', {
          name: 'Fast search',
          slug: 'fast-search',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(createFeatureMock).not.toHaveBeenCalled();
    });

    it('promoteFeature rejects on a published case study when the new feature has no seo_title', async () => {
      db.select.mockImplementationOnce(() => makeChain([{ id: 'row-1' }])); // row lookup
      db.select.mockImplementationOnce(() =>
        makeChain([{ status: 'published' }]),
      ); // getStatus

      await expect(
        service.promoteFeature('cs-1', 'row-1', {
          name: 'Fast search',
          slug: 'fast-search',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(createFeatureMock).not.toHaveBeenCalled();
    });
  });

  describe('tags & technologies', () => {
    it('attachTag checks the case study exists, then inserts idempotently', async () => {
      db.select.mockReturnValue(makeChain([{ id: 'cs-1' }]));
      db.insert.mockReturnValue(makeChain(undefined));

      await expect(service.attachTag('cs-1', 'tag-1')).resolves.toEqual({
        caseStudyId: 'cs-1',
        serviceTagId: 'tag-1',
      });
      expect(db.insert).toHaveBeenCalledTimes(1);
    });

    it('detachTag deletes without requiring the row to have existed', async () => {
      db.delete.mockReturnValue(makeChain(undefined));

      await expect(service.detachTag('cs-1', 'tag-1')).resolves.toEqual({
        caseStudyId: 'cs-1',
        serviceTagId: 'tag-1',
      });
    });
  });

  describe('services (directory)', () => {
    it('attachService checks the case study exists, then inserts idempotently', async () => {
      db.select.mockReturnValue(makeChain([{ id: 'cs-1' }]));
      db.insert.mockReturnValue(makeChain(undefined));

      await expect(service.attachService('cs-1', 'svc-1')).resolves.toEqual({
        caseStudyId: 'cs-1',
        serviceId: 'svc-1',
      });
      expect(db.insert).toHaveBeenCalledTimes(1);
    });

    it('detachService deletes without requiring the row to have existed', async () => {
      db.delete.mockReturnValue(makeChain(undefined));

      await expect(service.detachService('cs-1', 'svc-1')).resolves.toEqual({
        caseStudyId: 'cs-1',
        serviceId: 'svc-1',
      });
    });
  });

  describe('public reads', () => {
    it('findPublished returns [] without extra queries when there are no published case studies', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(service.findPublished()).resolves.toEqual([]);
      expect(db.select).toHaveBeenCalledTimes(1);
    });

    it('findPublished assembles each row with its category and headline features', async () => {
      const rows = [
        {
          id: 'cs-1',
          projectName: 'Northbound Villas',
          status: 'published',
          categoryId: 'cat-1',
        },
        {
          id: 'cs-2',
          projectName: 'Solo Project',
          status: 'published',
          categoryId: null,
        },
      ];
      const categories = [
        {
          id: 'cat-1',
          name: 'Booking & Transaction',
          slug: 'booking-transaction',
          icon: null,
        },
      ];
      const headlineRows = [
        {
          caseStudyId: 'cs-1',
          id: 'row-1',
          featureName: 'Real-time booking sync',
          customName: null,
        },
      ];

      db.select
        .mockImplementationOnce(() => makeChain(rows))
        .mockImplementationOnce(() => makeChain(categories))
        .mockImplementationOnce(() => makeChain(headlineRows));

      await expect(service.findPublished()).resolves.toEqual([
        {
          ...rows[0],
          category: categories[0],
          headlineFeatures: [{ id: 'row-1', name: 'Real-time booking sync' }],
        },
        { ...rows[1], category: null, headlineFeatures: [] },
      ]);
    });

    it('findPublishedBySlug throws NotFoundException when missing or not published', async () => {
      db.select.mockReturnValue(makeChain([]));

      await expect(
        service.findPublishedBySlug('missing-slug'),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('findPublishedBySlug assembles the case study with images/features/category/technologies/services/testimonials', async () => {
      const caseStudy = {
        id: 'cs-1',
        slug: 'northbound-villas',
        status: 'published',
        categoryId: 'cat-1',
      };
      const images = [{ id: 'img-1', url: 'https://cdn/example.png' }];
      const featureRows: unknown[] = [];
      const category = [
        {
          id: 'cat-1',
          name: 'Booking & Transaction',
          slug: 'booking-transaction',
          icon: null,
        },
      ];
      const technologies = [{ id: 'tech-1', name: 'Next.js', slug: 'nextjs' }];
      const linkedServices = [
        { id: 'svc-1', name: 'Web Development', slug: 'web-development' },
      ];
      const testimonialRows = [
        {
          id: 'testimonial-1',
          authorName: 'Jane Doe',
          quoteContent: 'Great partner.',
        },
      ];

      db.select
        .mockImplementationOnce(() => makeChain([caseStudy])) // the case study itself
        .mockImplementationOnce(() => makeChain(images)) // images
        .mockImplementationOnce(() => makeChain(featureRows)) // featuresFor's leftJoin select
        .mockImplementationOnce(() => makeChain(category)) // categoryFor
        .mockImplementationOnce(() => makeChain(technologies)) // technologies
        .mockImplementationOnce(() => makeChain(linkedServices)); // services
      testimonialsService.findPublishedForCaseStudy.mockResolvedValue(
        testimonialRows as Awaited<
          ReturnType<TestimonialsService['findPublishedForCaseStudy']>
        >,
      );

      await expect(
        service.findPublishedBySlug('northbound-villas'),
      ).resolves.toEqual({
        ...caseStudy,
        images,
        features: [],
        category: category[0],
        technologies,
        services: linkedServices,
        testimonials: testimonialRows,
      });

      const findPublishedForCaseStudy =
        // eslint-disable-next-line @typescript-eslint/unbound-method -- same jest.Mocked pattern as featuresService.create above in this file
        testimonialsService.findPublishedForCaseStudy;
      expect(findPublishedForCaseStudy).toHaveBeenCalledWith('cs-1');
    });
  });
});
