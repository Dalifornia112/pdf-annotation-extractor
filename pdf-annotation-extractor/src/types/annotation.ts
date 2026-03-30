export interface Annotation {
  id: string;
  type: 'highlight' | 'comment' | 'text' | 'stamp' | 'other';
  page: number;
  content: string;
  author?: string;
  createdAt?: string;
  position: { x: number; y: number };
  color?: string;
}

export type AnnotationType = Annotation['type'];