import { Test, TestingModule } from '@nestjs/testing';
import {
  ClientTestimonialsController,
  TestimonialsController,
  PublicTestimonialsController,
} from './testimonials.controller';
import { TestimonialsService } from './testimonials.service';

/* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-floating-promises --
 * see case-studies.controller.spec.ts for why this is safe here. */

describe('TestimonialsController', () => {
  let clientController: ClientTestimonialsController;
  let controller: TestimonialsController;
  let publicController: PublicTestimonialsController;
  let service: jest.Mocked<TestimonialsService>;

  beforeEach(async () => {
    const serviceMock: Partial<jest.Mocked<TestimonialsService>> = {
      findAll: jest.fn(),
      findForClient: jest.fn(),
      create: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      findFeaturedPublished: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [
        ClientTestimonialsController,
        TestimonialsController,
        PublicTestimonialsController,
      ],
      providers: [{ provide: TestimonialsService, useValue: serviceMock }],
    }).compile();

    clientController = module.get(ClientTestimonialsController);
    controller = module.get(TestimonialsController);
    publicController = module.get(PublicTestimonialsController);
    service = module.get(TestimonialsService);
  });

  it('delegates the client-scoped list/create routes to the service', () => {
    clientController.findForClient('client-1');
    expect(service.findForClient).toHaveBeenCalledWith('client-1');

    clientController.create('client-1', {
      authorName: 'Jane Doe',
      quoteContent: 'Great partner.',
    });
    expect(service.create).toHaveBeenCalledWith('client-1', {
      authorName: 'Jane Doe',
      quoteContent: 'Great partner.',
    });
  });

  it('delegates the single-record admin routes to the service', () => {
    controller.findAll();
    expect(service.findAll).toHaveBeenCalled();

    controller.findOne('testimonial-1');
    expect(service.findOne).toHaveBeenCalledWith('testimonial-1');

    controller.update('testimonial-1', { authorTitle: 'COO' });
    expect(service.update).toHaveBeenCalledWith('testimonial-1', {
      authorTitle: 'COO',
    });

    controller.remove('testimonial-1');
    expect(service.remove).toHaveBeenCalledWith('testimonial-1');
  });

  it('delegates the public featured route to the service', () => {
    publicController.findFeatured('true');
    expect(service.findFeaturedPublished).toHaveBeenCalled();
  });
});
