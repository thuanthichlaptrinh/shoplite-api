import { Injectable } from '@nestjs/common';
import { ResourceNotFoundException } from '../../../../shared/kernel/domain-exception.js';
import type { Product } from '../../domain/product.js';
import { ProductRepository } from '../ports/product.repository.js';

@Injectable()
export class GetProductQuery {
  constructor(private readonly products: ProductRepository) {}

  async execute(id: number): Promise<Product> {
    const product = await this.products.findById(id);
    if (!product) {
      throw new ResourceNotFoundException('Product');
    }
    return product;
  }
}
