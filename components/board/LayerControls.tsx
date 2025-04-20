'use client';

import { useCanvasStore } from '@/store/useCanvasStore';

export default function LayerControls() {
  const { layers, activeLayer, addLayer, toggleLayer, setActiveLayer } = useCanvasStore();

  return (
    <div className="fixed right-4 top-20 bg-white p-2 rounded-lg shadow-lg">
      <div className="flex flex-col gap-2">
        <button
          onClick={() => addLayer(`Layer ${layers.length + 1}`)}
          className="bg-blue-500 text-white px-2 py-1 rounded text-sm"
        >
          Add Layer
        </button>
        {layers.map(layer => (
          <div key={layer.id} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={layer.visible}
              onChange={() => toggleLayer(layer.id)}
            />
            <div
              className={`cursor-pointer ${activeLayer === layer.id ? 'font-bold' : ''}`}
              onClick={() => setActiveLayer(layer.id)}
            >
              {layer.name}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
