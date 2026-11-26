import type { Segment } from "./segment";

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  segment: Segment;
}