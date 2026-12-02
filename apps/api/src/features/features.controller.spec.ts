import { Test, TestingModule } from '@nestjs/testing';
import {
  FeaturesController,
  MatrixController,
  PublicFeaturesController,
} from './features.controller';
import { FeaturesService } from './features.service';

/* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-floating-promises --
 * see case-studies.controller.spec.ts for why this is safe here. */

describe('FeaturesController', () => {
  let controller: FeaturesController;
  let matrixController: MatrixController;
  let publicController: PublicFeaturesController;
  let service: jest.Mocked<FeaturesService>;

  beforeEach(async () => {
    const serviceMock: Partial<jest.Mocked<FeaturesService>> = {
      findAll: jest.fn(),
      findAllForMatrix: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      createCell: jest.fn(),
      updateCell: jest.fn(),
      removeCell: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [
        FeaturesController,
        MatrixController,
        PublicFeaturesController,
      ],
      providers: [{ provide: FeaturesService, useValue: serviceMock }],
    }).compile();

    controller = module.get(FeaturesController);
    matrixController = module.get(MatrixController);
    publicController = module.get(PublicFeaturesController);
    service = module.get(FeaturesService);
  });

  it('delegates every admin features route to the service, joined with matrix cells', () => {
    controller.findAll();
    expect(service.findAllForMatrix).toHaveBeenCalled();

    controller.create({
      name: 'Real-time booking sync',
      slug: 'real-time-booking-sync',
    });
    expect(service.create).toHaveBeenCalledWith({
      name: 'Real-time booking sync',
      slug: 'real-time-booking-sync',
    });

    controller.findOne('feat-1');
    expect(service.findOne).toHaveBeenCalledWith('feat-1');

    controller.update('feat-1', { name: 'New Name' });
    expect(service.update).toHaveBeenCalledWith('feat-1', { name: 'New Name' });

    controller.remove('feat-1');
    expect(service.remove).toHaveBeenCalledWith('feat-1');
  });

  it('delegates matrix cell routes to the service', () => {
    matrixController.create({ categoryId: 'cat-1', featureId: 'feat-1' });
    expect(service.createCell).toHaveBeenCalledWith({
      categoryId: 'cat-1',
      featureId: 'feat-1',
    });

    matrixController.update('cell-1', { value: 'core' });
    expect(service.updateCell).toHaveBeenCalledWith('cell-1', {
      value: 'core',
    });

    matrixController.remove('cell-1');
    expect(service.removeCell).toHaveBeenCalledWith('cell-1');
  });

  it('delegates public routes to the service', () => {
    publicController.findAll();
    expect(service.findAll).toHaveBeenCalled();

    publicController.findMatrix();
    expect(service.findAllForMatrix).toHaveBeenCalled();
  });
});
