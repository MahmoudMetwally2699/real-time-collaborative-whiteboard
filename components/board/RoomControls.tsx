'use client';

import { useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { useCanvasStore } from '@/store/useCanvasStore';

export default function RoomControls() {
  const [showExportMenu, setShowExportMenu] = useState(false);
  const { user } = useUser();

  const handleExport = (format: 'png' | 'jpeg' | 'svg') => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;

    if (format === 'svg') {
      // Convert canvas to SVG
      const svgData = canvas.toDataURL('image/svg+xml');
      downloadFile(svgData, 'whiteboard.svg');
    } else {
      const dataUrl = canvas.toDataURL(`image/${format}`);
      downloadFile(dataUrl, `whiteboard.${format}`);
    }
  };

  const downloadFile = (dataUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();
  };

  return (
    <div className="fixed top-4 right-4 flex gap-2 z-50">
      <div className="relative">
        <button
          onClick={() => setShowExportMenu(!showExportMenu)}
          className="bg-white px-4 py-2 rounded-md shadow-sm hover:bg-gray-50 active:bg-gray-100 transition-colors duration-200 cursor-pointer"
        >
          Export ▼
        </button>
        {showExportMenu && (
          <div className="absolute right-0 mt-2 bg-white rounded-md shadow-lg p-2 flex flex-col gap-1">
            <button
              onClick={() => handleExport('png')}
              className="px-4 py-1 hover:bg-gray-100 rounded text-left"
            >
              PNG
            </button>
            <button
              onClick={() => handleExport('jpeg')}
              className="px-4 py-1 hover:bg-gray-100 rounded text-left"
            >
              JPEG
            </button>
            <button
              onClick={() => handleExport('svg')}
              className="px-4 py-1 hover:bg-gray-100 rounded text-left"
            >
              SVG
            </button>
          </div>
        )}
      </div>
      <span className="bg-white px-4 py-2 rounded-md shadow-sm inline-flex items-center">
        👤 {user?.username || 'Guest'}
      </span>
    </div>
  );
}
