export type TracingMode = 'plain' | 'fathah' | 'kesrah' | 'dammah' | 'sukoon';

export interface Point2D {
  x: number;
  y: number;
}

export interface TracingLetter {
  char: string;
  enName: string;
  arName: string;
  guideDots: Point2D[];
  diacriticDots: Point2D[];
  harakatGuideDots?: Point2D[];
  altGuideDots?: Point2D[];
  subGuideDots?: [Point2D[], Point2D[]];
}

export function getTracingLetters(mode: TracingMode): TracingLetter[];
