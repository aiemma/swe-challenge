import type { Segment } from "./segment";

export interface Group {
  id: string;
  allowedSegments: Segment[];
}