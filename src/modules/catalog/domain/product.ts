export interface Product {
  readonly id: number;
  readonly categoryId: number;
  readonly categoryName: string;
  readonly name: string;
  readonly slug: string;
  readonly description: string | null;
  /** In dong, without decimals, from 1. */
  readonly price: number;
  readonly stock: number;
  readonly lockVersion: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
