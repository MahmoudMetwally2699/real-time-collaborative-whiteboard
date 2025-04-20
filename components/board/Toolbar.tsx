'use client';

import { useEffect } from 'react';
import { useToolStore } from '@/store/useToolStore';
import { useCanvasStore } from '@/store/useCanvasStore';
import { Tool } from '@/lib/types/board';

const tools: { id: Tool; label: string }[] = [
  { id: 'pencil', label: '✏️' },
  { id: 'line', label: '╱' },
  { id: 'rectangle', label: '□' },
  { id: 'circle', label: '○' },
  { id: 'text', label: 'T' },
  { id: 'select', label: '↖️' },
];

export default function Toolbar() {
  const { currentTool, color, size, setTool, setColor, setSize } = useToolStore();
  const { undo, redo } = useCanvasStore();

  useEffect(() => {
    const handleKeyboard = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z') {
          e.preventDefault();
          if (e.shiftKey) {
            redo();
          } else {
            undo();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyboard);
    return () => window.removeEventListener('keydown', handleKeyboard);
  }, [undo, redo]);

  return (
    <div className="fixed top-4 left-1/2 transform -translate-x-1/2 bg-white rounded-lg shadow-lg p-2 flex items-center gap-2 z-50">
      {tools.map((tool) => (
        <button
          key={tool.id}
          className={`p-2 rounded cursor-pointer transition-all duration-200 ${
            currentTool === tool.id
              ? 'bg-blue-100 shadow-inner scale-110'
              : 'hover:bg-gray-100 hover:scale-105'
          }`}
          onClick={() => {
            console.log('Clicking tool:', tool.id);
            setTool(tool.id);
          }}
          style={{ cursor: 'pointer' }}
          title={tool.label}
        >
          <span className="text-xl select-none">{tool.label}</span>
        </button>
      ))}
      <div className="w-px h-6 bg-gray-200 mx-2" />
      <button
        onClick={undo}
        className="p-2 rounded cursor-pointer hover:bg-gray-100"
        title="Undo (Ctrl+Z)"
      >
        ↩️
      </button>
      <button
        onClick={redo}
        className="p-2 rounded cursor-pointer hover:bg-gray-100"
        title="Redo (Ctrl+Shift+Z)"
      >
        ↪️
      </button>
      <div className="w-px h-6 bg-gray-200 mx-2" />
      <input
        type="color"
        value={color}
        onChange={(e) => setColor(e.target.value)}
        className="w-8 h-8 cursor-pointer"
        style={{ cursor: 'pointer' }}
      />
      <input
        type="range"
        min="1"
        max="20"
        value={size}
        onChange={(e) => setSize(Number(e.target.value))}
        className="w-24 cursor-pointer"
        style={{ cursor: 'pointer' }}
      />
    </div>
  );
}
