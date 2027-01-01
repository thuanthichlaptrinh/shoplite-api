import { Injectable } from '@nestjs/common';
import type { Page } from '../../../../shared/kernel/page.js';
import type { Product } from '../../domain/product.js';
import type { ListProductsInput } from '../dto/product.dto.js';
import { ProductRepository } from '../ports/product.repository.js';

@Injectable()
export class ListProductsQuery {
  constructor(private readonly products: ProductRepository) {}

  execute(input: ListProductsInput): Promise<Page<Product>> {
    return this.products.list(input);
  }
}
