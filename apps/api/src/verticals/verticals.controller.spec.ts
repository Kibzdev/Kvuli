import { Test, TestingModule } from '@nestjs/testing';
import { VerticalsController } from './verticals.controller';
import { VerticalsService } from './verticals.service';

/* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-floating-promises --
 * see case-studies.controller.spec.ts for why this is safe here. */

describe('VerticalsController', () => {
  let controller: VerticalsController;
  let service: jest.Mocked<VerticalsService>;

  beforeEach(async () => {
    const serviceMock: Partial<jest.Mocked<VerticalsService>> = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [VerticalsController],
      providers: [{ provide: VerticalsService, useValue: serviceMock }],
    }).compile();

    controller = module.get(VerticalsController);
    service = module.get(VerticalsService);
  });

  it('delegates every route to the service', () => {
    controller.findAll();
    expect(service.findAll).toHaveBeenCalled();

    controller.create({ name: 'Hospitality' });
    expect(service.create).toHaveBeenCalledWith({ name: 'Hospitality' });

    controller.findOne('vert-1');
    expect(service.findOne).toHaveBeenCalledWith('vert-1');

    controller.update('vert-1', { name: 'New Name' });
    expect(service.update).toHaveBeenCalledWith('vert-1', { name: 'New Name' });

    controller.remove('vert-1');
    expect(service.remove).toHaveBeenCalledWith('vert-1');
  });
});
