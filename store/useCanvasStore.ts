import { create } from 'zustand';

interface Layer {
  id: string;
  name: string;
  visible: boolean;
  imageData: ImageData | null;
}

interface CanvasState {
  history: ImageData[];
  currentStep: number;
  layers: Layer[];
  activeLayer: string;
  addToHistory: (imageData: ImageData) => void;
  undo: () => void;
  redo: () => void;
  addLayer: (name: string) => void;
  toggleLayer: (id: string) => void;
  setActiveLayer: (id: string) => void;
  getCurrentState: () => ImageData | null;
}

export const useCanvasStore = create<CanvasState>((set, get) => ({
  history: [],
  currentStep: -1,
  layers: [{ id: 'base', name: 'Base Layer', visible: true, imageData: null }],
  activeLayer: 'base',

  getCurrentState: () => {
    const state = get();
    if (state.currentStep >= 0 && state.history.length > 0) {
      return state.history[state.currentStep];
    }
    return null;
  },

  addToHistory: (imageData) => set(state => {
    const newHistory = [...state.history.slice(0, state.currentStep + 1), imageData];
    return {
      history: newHistory,
      currentStep: newHistory.length - 1
    };
  }),

  undo: () => {
    const state = get();
    const canvas = document.querySelector('canvas');
    const ctx = canvas?.getContext('2d');

    if (state.currentStep >= 0 && ctx) {  // Changed from > 0 to >= 0
      const newStep = state.currentStep - 1;

      if (newStep >= 0) {
        const previousState = state.history[newStep];
        ctx.putImageData(previousState, 0, 0);
      } else {
        // Clear canvas if going back to initial state
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      }

      set({ currentStep: newStep });
    }
  },

  redo: () => {
    const state = get();
    const canvas = document.querySelector('canvas');
    const ctx = canvas?.getContext('2d');

    if (ctx && state.currentStep < state.history.length - 1) {
      const newStep = state.currentStep + 1;
      const nextState = state.history[newStep];
      ctx.putImageData(nextState, 0, 0);
      set({ currentStep: newStep });
    }
  },

  addLayer: (name) => set(state => ({
    layers: [...state.layers, {
      id: Date.now().toString(),
      name,
      visible: true,
      imageData: null
    }]
  })),

  toggleLayer: (id) => set(state => ({
    layers: state.layers.map(layer =>
      layer.id === id ? { ...layer, visible: !layer.visible } : layer
    )
  })),

  setActiveLayer: (id) => set({ activeLayer: id })
}));
