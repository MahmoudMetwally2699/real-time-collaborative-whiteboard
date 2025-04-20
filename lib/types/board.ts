export type Tool = 'pencil' | 'line' | 'rectangle' | 'circle' | 'text' | 'select';

export interface DrawingSettings {
  color: string;
  size: number;
  opacity: number;
  tool: Tool;
}

export interface Point {
  x: number;
  y: number;
}
