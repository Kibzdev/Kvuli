import { Test, TestingModule } from '@nestjs/testing';
import {
  ClientsController,
  PublicClientsController,
} from './clients.controller';
import { ClientsService } from './clients.service';

/* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-floating-promises --
 * see case-studies.controller.spec.ts for why this is safe here. */

describe('ClientsController', () => {
  let controller: ClientsController;
  let publicController: PublicClientsController;
  let service: jest.Mocked<ClientsService>;

  beforeEach(async () => {
    const serviceMock: Partial<jest.Mocked<ClientsService>> = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      findPublished: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ClientsController, PublicClientsController],
      providers: [{ provide: ClientsService, useValue: serviceMock }],
    }).compile();

    controller = module.get(ClientsController);
    publicController = module.get(PublicClientsController);
    service = module.get(ClientsService);
  });

  it('delegates every admin clients route to the service', () => {
    controller.findAll();
    expect(service.findAll).toHaveBeenCalled();

    controller.create({
      displayName: 'Northbound Hospitality Group',
      slug: 'northbound-hospitality-group',
    });
    expect(service.create).toHaveBeenCalledWith({
      displayName: 'Northbound Hospitality Group',
      slug: 'northbound-hospitality-group',
    });

    controller.findOne('client-1');
    expect(service.findOne).toHaveBeenCalledWith('client-1');

    controller.update('client-1', { displayName: 'New Name' });
    expect(service.update).toHaveBeenCalledWith('client-1', {
      displayName: 'New Name',
    });

    controller.remove('client-1');
    expect(service.remove).toHaveBeenCalledWith('client-1');
  });

  it('delegates the public clients route to the service', () => {
    publicController.findAll();
    expect(service.findPublished).toHaveBeenCalled();
  });
});
