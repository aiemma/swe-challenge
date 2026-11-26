export type Segment = 'A' | 'B';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  segment: Segment;
}

export interface ProductPage {
  items: Product[];
  nextCursor: string | null;
}