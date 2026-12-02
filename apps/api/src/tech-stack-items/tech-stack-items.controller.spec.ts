import { Test, TestingModule } from '@nestjs/testing';
import { TechStackItemsController } from './tech-stack-items.controller';
import { TechStackItemsService } from './tech-stack-items.service';

/* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-floating-promises --
 * see case-studies.controller.spec.ts for why this is safe here. */

describe('TechStackItemsController', () => {
  let controller: TechStackItemsController;
  let service: jest.Mocked<TechStackItemsService>;

  beforeEach(async () => {
    const serviceMock: Partial<jest.Mocked<TechStackItemsService>> = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TechStackItemsController],
      providers: [{ provide: TechStackItemsService, useValue: serviceMock }],
    }).compile();

    controller = module.get(TechStackItemsController);
    service = module.get(TechStackItemsService);
  });

  it('delegates every route to the service', () => {
    controller.findAll();
    expect(service.findAll).toHaveBeenCalled();

    controller.create({ name: 'Next.js', slug: 'nextjs', layer: 'frontend' });
    expect(service.create).toHaveBeenCalledWith({
      name: 'Next.js',
      slug: 'nextjs',
      layer: 'frontend',
    });

    controller.findOne('tech-1');
    expect(service.findOne).toHaveBeenCalledWith('tech-1');

    controller.update('tech-1', { name: 'New Name' });
    expect(service.update).toHaveBeenCalledWith('tech-1', { name: 'New Name' });

    controller.remove('tech-1');
    expect(service.remove).toHaveBeenCalledWith('tech-1');
  });
});
