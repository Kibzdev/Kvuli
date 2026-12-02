import { Test, TestingModule } from '@nestjs/testing';
import {
  CategoriesController,
  PublicCategoriesController,
} from './categories.controller';
import { CategoriesService } from './categories.service';

/* eslint-disable @typescript-eslint/unbound-method, @typescript-eslint/no-floating-promises --
 * see case-studies.controller.spec.ts for why this is safe here. */

describe('CategoriesController', () => {
  let controller: CategoriesController;
  let publicController: PublicCategoriesController;
  let service: jest.Mocked<CategoriesService>;

  beforeEach(async () => {
    const serviceMock: Partial<jest.Mocked<CategoriesService>> = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      addTag: jest.fn(),
      updateTag: jest.fn(),
      removeTag: jest.fn(),
      addComponent: jest.fn(),
      updateComponent: jest.fn(),
      removeComponent: jest.fn(),
      findPublished: jest.fn(),
      findPublishedBySlug: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController, PublicCategoriesController],
      providers: [{ provide: CategoriesService, useValue: serviceMock }],
    }).compile();

    controller = module.get(CategoriesController);
    publicController = module.get(PublicCategoriesController);
    service = module.get(CategoriesService);
  });

  it('delegates every admin categories route to the service', () => {
    controller.findAll();
    expect(service.findAll).toHaveBeenCalled();

    controller.create({
      name: 'Marketplace/Directory',
      slug: 'marketplace-directory',
    });
    expect(service.create).toHaveBeenCalledWith({
      name: 'Marketplace/Directory',
      slug: 'marketplace-directory',
    });

    controller.findOne('cat-1');
    expect(service.findOne).toHaveBeenCalledWith('cat-1');

    controller.update('cat-1', { name: 'New Name' });
    expect(service.update).toHaveBeenCalledWith('cat-1', { name: 'New Name' });

    controller.remove('cat-1');
    expect(service.remove).toHaveBeenCalledWith('cat-1');
  });

  it('delegates tag sub-resource routes to the service', () => {
    controller.addTag('cat-1', { label: 'Multi-vendor' });
    expect(service.addTag).toHaveBeenCalledWith('cat-1', {
      label: 'Multi-vendor',
    });

    controller.updateTag('cat-1', 'tag-1', { label: 'Updated' });
    expect(service.updateTag).toHaveBeenCalledWith('cat-1', 'tag-1', {
      label: 'Updated',
    });

    controller.removeTag('cat-1', 'tag-1');
    expect(service.removeTag).toHaveBeenCalledWith('cat-1', 'tag-1');
  });

  it('delegates component sub-resource routes to the service', () => {
    controller.addComponent('cat-1', {
      group: 'core',
      label: 'Vendor onboarding',
    });
    expect(service.addComponent).toHaveBeenCalledWith('cat-1', {
      group: 'core',
      label: 'Vendor onboarding',
    });

    controller.updateComponent('cat-1', 'comp-1', { label: 'Updated' });
    expect(service.updateComponent).toHaveBeenCalledWith('cat-1', 'comp-1', {
      label: 'Updated',
    });

    controller.removeComponent('cat-1', 'comp-1');
    expect(service.removeComponent).toHaveBeenCalledWith('cat-1', 'comp-1');
  });

  it('delegates public categories routes to the service', () => {
    publicController.findAll();
    expect(service.findPublished).toHaveBeenCalled();

    publicController.findBySlug('marketplace-directory');
    expect(service.findPublishedBySlug).toHaveBeenCalledWith(
      'marketplace-directory',
    );
  });
});
