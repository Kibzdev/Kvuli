import { Test, TestingModule } from '@nestjs/testing';
import {
  CaseStudiesController,
  CaseStudyServicesController,
  CaseStudyTagsController,
  CaseStudyTechnologiesController,
  PublicCaseStudiesController,
} from './case-studies.controller';
import { CaseStudiesService } from './case-studies.service';

/* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-floating-promises --
 * `service.*` below are jest.fn() mocks on a plain object (not bound class
 * methods), so referencing them unbound is safe; and the controller calls
 * just need to fire synchronously to prove delegation, not be awaited. */

describe('CaseStudiesController', () => {
  let controller: CaseStudiesController;
  let tagsController: CaseStudyTagsController;
  let technologiesController: CaseStudyTechnologiesController;
  let servicesController: CaseStudyServicesController;
  let publicController: PublicCaseStudiesController;
  let service: jest.Mocked<CaseStudiesService>;

  beforeEach(async () => {
    const serviceMock: Partial<jest.Mocked<CaseStudiesService>> = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      addImage: jest.fn(),
      removeImage: jest.fn(),
      addFeature: jest.fn(),
      updateFeature: jest.fn(),
      removeFeature: jest.fn(),
      promoteFeature: jest.fn(),
      attachTag: jest.fn(),
      detachTag: jest.fn(),
      attachTechnology: jest.fn(),
      detachTechnology: jest.fn(),
      attachService: jest.fn(),
      detachService: jest.fn(),
      findPublished: jest.fn(),
      findPublishedBySlug: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [
        CaseStudiesController,
        CaseStudyTagsController,
        CaseStudyTechnologiesController,
        CaseStudyServicesController,
        PublicCaseStudiesController,
      ],
      providers: [{ provide: CaseStudiesService, useValue: serviceMock }],
    }).compile();

    controller = module.get(CaseStudiesController);
    tagsController = module.get(CaseStudyTagsController);
    technologiesController = module.get(CaseStudyTechnologiesController);
    servicesController = module.get(CaseStudyServicesController);
    publicController = module.get(PublicCaseStudiesController);
    service = module.get(CaseStudiesService);
  });

  it('delegates every case-study route to the service', () => {
    controller.findAll();
    expect(service.findAll).toHaveBeenCalled();

    controller.create({ projectName: 'X', slug: 'x' });
    expect(service.create).toHaveBeenCalledWith({
      projectName: 'X',
      slug: 'x',
    });

    controller.findOne('cs-1');
    expect(service.findOne).toHaveBeenCalledWith('cs-1');

    controller.update('cs-1', { projectName: 'Y' });
    expect(service.update).toHaveBeenCalledWith('cs-1', { projectName: 'Y' });

    controller.remove('cs-1');
    expect(service.remove).toHaveBeenCalledWith('cs-1');

    controller.addImage('cs-1', { url: 'https://cdn/a.png' });
    expect(service.addImage).toHaveBeenCalledWith('cs-1', {
      url: 'https://cdn/a.png',
    });

    controller.removeImage('cs-1', 'img-1');
    expect(service.removeImage).toHaveBeenCalledWith('cs-1', 'img-1');

    controller.addFeature('cs-1', { customName: 'Fast search' });
    expect(service.addFeature).toHaveBeenCalledWith('cs-1', {
      customName: 'Fast search',
    });

    controller.updateFeature('cs-1', 'feat-1', {
      customName: 'Faster search',
    });
    expect(service.updateFeature).toHaveBeenCalledWith('cs-1', 'feat-1', {
      customName: 'Faster search',
    });

    controller.removeFeature('cs-1', 'feat-1');
    expect(service.removeFeature).toHaveBeenCalledWith('cs-1', 'feat-1');

    controller.promoteFeature('cs-1', 'feat-1', {
      name: 'Fast search',
      slug: 'fast-search',
    });
    expect(service.promoteFeature).toHaveBeenCalledWith('cs-1', 'feat-1', {
      name: 'Fast search',
      slug: 'fast-search',
    });
  });

  it('delegates case-study-tags routes to the service', () => {
    tagsController.attach({ caseStudyId: 'cs-1', serviceTagId: 'tag-1' });
    expect(service.attachTag).toHaveBeenCalledWith('cs-1', 'tag-1');

    tagsController.detach('cs-1', 'tag-1');
    expect(service.detachTag).toHaveBeenCalledWith('cs-1', 'tag-1');
  });

  it('delegates case-study-technologies routes to the service', () => {
    technologiesController.attach({
      caseStudyId: 'cs-1',
      techStackItemId: 'tech-1',
    });
    expect(service.attachTechnology).toHaveBeenCalledWith('cs-1', 'tech-1');

    technologiesController.detach('cs-1', 'tech-1');
    expect(service.detachTechnology).toHaveBeenCalledWith('cs-1', 'tech-1');
  });

  it('delegates case-study-services routes to the service', () => {
    servicesController.attach({ caseStudyId: 'cs-1', serviceId: 'svc-1' });
    expect(service.attachService).toHaveBeenCalledWith('cs-1', 'svc-1');

    servicesController.detach('cs-1', 'svc-1');
    expect(service.detachService).toHaveBeenCalledWith('cs-1', 'svc-1');
  });

  it('delegates public case-studies routes to the service', () => {
    publicController.findAll();
    expect(service.findPublished).toHaveBeenCalled();

    publicController.findBySlug('northbound-villas');
    expect(service.findPublishedBySlug).toHaveBeenCalledWith(
      'northbound-villas',
    );
  });
});
