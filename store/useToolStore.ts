import { create } from 'zustand';
import { Tool } from '@/lib/types/board';

interface ToolState {
  currentTool: Tool;
  color: string;
  size: number;
  opacity: number;
  setTool: (tool: Tool) => void;
  setColor: (color: string) => void;
  setSize: (size: number) => void;
  setOpacity: (opacity: number) => void;
}

export const useToolStore = create<ToolState>((set) => ({
  currentTool: 'pencil',
  color: '#000000',
  size: 2,
  opacity: 1,
  setTool: (tool) => {
    console.log('Setting tool:', tool); // Debug log
    set({ currentTool: tool })
  },
  setColor: (color) => set({ color }),
  setSize: (size) => set({ size }),
  setOpacity: (opacity) => set({ opacity }),
}));
