import { Test, TestingModule } from '@nestjs/testing';
import {
  PublicServicesController,
  ServicesController,
  ServiceTechnologiesController,
} from './services.controller';
import { ServicesService } from './services.service';

/* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-floating-promises --
 * see case-studies.controller.spec.ts for why this is safe here. */

describe('ServicesController', () => {
  let controller: ServicesController;
  let technologiesController: ServiceTechnologiesController;
  let publicController: PublicServicesController;
  let service: jest.Mocked<ServicesService>;

  beforeEach(async () => {
    const serviceMock: Partial<jest.Mocked<ServicesService>> = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      attachTechnology: jest.fn(),
      detachTechnology: jest.fn(),
      findPublished: jest.fn(),
      findPublishedBySlug: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [
        ServicesController,
        ServiceTechnologiesController,
        PublicServicesController,
      ],
      providers: [{ provide: ServicesService, useValue: serviceMock }],
    }).compile();

    controller = module.get(ServicesController);
    technologiesController = module.get(ServiceTechnologiesController);
    publicController = module.get(PublicServicesController);
    service = module.get(ServicesService);
  });

  it('delegates every admin services route to the service', () => {
    controller.findAll();
    expect(service.findAll).toHaveBeenCalled();

    controller.create({ name: 'Web Development', slug: 'web-development' });
    expect(service.create).toHaveBeenCalledWith({
      name: 'Web Development',
      slug: 'web-development',
    });

    controller.findOne('svc-1');
    expect(service.findOne).toHaveBeenCalledWith('svc-1');

    controller.update('svc-1', { name: 'New Name' });
    expect(service.update).toHaveBeenCalledWith('svc-1', { name: 'New Name' });

    controller.remove('svc-1');
    expect(service.remove).toHaveBeenCalledWith('svc-1');
  });

  it('delegates service-technologies routes to the service', () => {
    technologiesController.attach({
      serviceId: 'svc-1',
      techStackItemId: 'tech-1',
    });
    expect(service.attachTechnology).toHaveBeenCalledWith('svc-1', 'tech-1');

    technologiesController.detach('svc-1', 'tech-1');
    expect(service.detachTechnology).toHaveBeenCalledWith('svc-1', 'tech-1');
  });

  it('delegates public services routes to the service', () => {
    publicController.findAll();
    expect(service.findPublished).toHaveBeenCalled();

    publicController.findBySlug('web-development');
    expect(service.findPublishedBySlug).toHaveBeenCalledWith('web-development');
  });
});
