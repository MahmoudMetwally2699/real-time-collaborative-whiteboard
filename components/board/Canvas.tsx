'use client';

import { useEffect, useRef, useState } from 'react';
import { useToolStore } from '@/store/useToolStore';
import { useCanvasStore } from '@/store/useCanvasStore';
import { Point } from '@/lib/types/board';
import { getSocket } from '@/lib/socket';
import { useParams, useRouter } from 'next/navigation';

export default function Canvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [baseImage, setBaseImage] = useState<ImageData | null>(null);
  const { currentTool, color, size, opacity } = useToolStore();
  const { addToHistory, getCurrentState } = useCanvasStore();
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<Point | null>(null);
  const [lastPoint, setLastPoint] = useState<Point | null>(null);
  const [selectionRect, setSelectionRect] = useState<{ start: Point; end: Point } | null>(null);
  const [textInput, setTextInput] = useState<{
    text: string;
    position: Point;
    isEditing: boolean;
  } | null>(null);
  const params = useParams();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [debug, setDebug] = useState<string[]>([]);
  const boardCreationRef = useRef(false);

  const logDebug = (msg: string) => {
    console.log(msg);
    if (msg.includes('[') && msg.length > 200) {
      const truncated = msg.substring(0, 200) + '... [truncated]';
      setDebug(prev => [...prev, truncated]);
    } else {
      setDebug(prev => [...prev, msg]);
    }
  };

  const getCursorStyle = () => {
    switch (currentTool) {
      case 'select':
        return 'default';
      case 'text':
        return 'text';
      case 'pencil':
        return `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="black"><circle cx="2" cy="2" r="2"/></svg>') 2 2, auto`;
      default:
        return 'crosshair';
    }
  };

  const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        'Content-Type': 'application/json',
      },
      credentials: 'include'
    });

    if (!response.ok) {
      logDebug(`Fetch error: ${response.status} ${response.statusText}`);
      const text = await response.text();
      logDebug(`Error details: ${text}`);
      throw new Error(`Request failed: ${response.statusText}`);
    }

    return response;
  };

  useEffect(() => {
    const createNewBoard = async () => {
      if (params.boardId !== 'new' || boardCreationRef.current) return;

      boardCreationRef.current = true;
      setIsLoading(true);

      try {
        const response = await fetchWithAuth('/api/boards', {
          method: 'POST'
        });

        const newBoard = await response.json();

        if (!newBoard?.id) {
          throw new Error('Invalid board data received');
        }

        logDebug(`Created new board: ${newBoard.id}`);

        // Replace timeout with proper state management
        const newUrl = `/board/${newBoard.id}`;
        logDebug(`Redirecting to: ${newUrl}`);
        router.replace(newUrl);

      } catch (error) {
        console.error('Error creating board:', error);
        logDebug(`Error creating board: ${error}`);
        boardCreationRef.current = false;
      } finally {
        setIsLoading(false);
      }
    };

    // Call createNewBoard immediately if we're on the "new" route
    if (params.boardId === 'new') {
      createNewBoard();
    }
  }, [params.boardId, router]);

  useEffect(() => {
    const setupBoard = async () => {
      if (params.boardId === 'new') return; // Skip setup for new board

      const canvas = canvasRef.current;
      if (!canvas) {
        logDebug('Canvas ref is null');
        return;
      }

      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      logDebug(`Canvas size set to: ${canvas.width}x${canvas.height}`);

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) {
        logDebug('Failed to get canvas context');
        return;
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.globalAlpha = opacity;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      try {
        logDebug('Loading board data...');
        const response = await fetchWithAuth(`/api/boards/${params.boardId}`);
        const board = await response.json();
        logDebug(`Loaded board: ${board.id}`);
        logDebug(`Board data: ${JSON.stringify(board.data)}`);

        if (board?.data?.history?.[0]) {
          const lastState = board.data.history[0];
          logDebug(`Found history data: ${lastState.width}x${lastState.height}`);

          if (!lastState.data || !Array.isArray(lastState.data)) {
            logDebug('Invalid lastState.data - not an array');
            return;
          }

          const bufferCanvas = document.createElement('canvas');
          bufferCanvas.width = lastState.width;
          bufferCanvas.height = lastState.height;
          const bufferCtx = bufferCanvas.getContext('2d');

          if (!bufferCtx) {
            logDebug('Failed to get buffer context');
            return;
          }

          try {
            const imageData = new ImageData(
              new Uint8ClampedArray(lastState.data),
              lastState.width,
              lastState.height
            );
            logDebug(`Created ImageData: ${imageData.width}x${imageData.height}, data length: ${imageData.data.length}`);

            bufferCtx.putImageData(imageData, 0, 0);
            logDebug('Image data put on buffer canvas');

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            const scale = Math.min(
              canvas.width / lastState.width,
              canvas.height / lastState.height
            );

            const scaledWidth = lastState.width * scale;
            const scaledHeight = lastState.height * scale;
            const x = (canvas.width - scaledWidth) / 2;
            const y = (canvas.height - scaledHeight) / 2;

            ctx.drawImage(bufferCanvas, x, y, scaledWidth, scaledHeight);
            logDebug(`Buffer canvas drawn to main canvas at ${x}, ${y}, ${scaledWidth}x${scaledHeight}`);

            const newState = ctx.getImageData(0, 0, canvas.width, canvas.height);
            addToHistory(newState);
            logDebug('Canvas state restored');
          } catch (e) {
            console.error('Error during image data processing:', e);
            logDebug(`Error during image data processing: ${e}`);
          }
        } else {
          logDebug('No history data found in board');
        }
      } catch (error) {
        console.error('Error loading board:', error);
        logDebug(`Error loading board: ${error}`);
      } finally {
        setIsLoading(false);
      }
    };

    setupBoard();
  }, [params.boardId, color, size, opacity, addToHistory]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.globalAlpha = opacity;
    }
  }, [color, size, opacity]);

//   const saveToServer = async (imageData: ImageData) => {
//     if (params.boardId === 'new') return;

//     try {
//       logDebug('Saving to server...');

//       // Convert ImageData to a serializable format
//       const serializedData = Array.from(imageData.data);

//       const boardData = {
//         data: {
//           history: [{
//             data: serializedData,
//             width: imageData.width,
//             height: imageData.height,
//             timestamp: Date.now()
//           }]
//         }
//       };

//       logDebug(`Saving board data: ${JSON.stringify({
//         boardId: params.boardId,
//         dataSize: serializedData.length,
//         dimensions: `${imageData.width}x${imageData.height}`
//       })}`);

//       const response = await fetchWithAuth(`/api/boards/${params.boardId}`, {
//         method: 'PUT',
//         headers: {
//           'Content-Type': 'application/json',
//         },
//         body: JSON.stringify(boardData),
//       });

//       const savedBoard = await response.json();

//       if (response.ok) {
//         logDebug(`Saved successfully. New history length: ${
//           (savedBoard.data?.history?.length || 0)}`);
//       } else {
//         throw new Error(savedBoard.error || 'Failed to save board');
//       }

//     } catch (error) {
//       console.error('Error saving to server:', error);
//       logDebug(`Error saving to server: ${error}`);
//     }
//   };
const saveToServer = async (imageData: ImageData) => {
    if (params.boardId === 'new') return;

    try {
      logDebug('Saving to server...');

      // Convert ImageData to a serializable format
      const serializedData = Array.from(imageData.data);

      const boardData = {
        data: {
          history: [{
            data: serializedData,
            width: imageData.width,
            height: imageData.height,
            timestamp: Date.now()
          }]
        }
      };

      logDebug(`Preparing to save: ${JSON.stringify({
        boardId: params.boardId,
        dataSize: serializedData.length,
        dimensions: `${imageData.width}x${imageData.height}`
      })}`);

      try {
        const response = await fetchWithAuth(`/api/boards/${params.boardId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(boardData),
        });

        const savedBoard = await response.json();

        if (response.ok) {
          // Verify what we got back
          const historyLength = savedBoard.data?.history?.length || 0;
          logDebug(`Saved successfully. New history length: ${historyLength}`);

          // If we have history but length is 0, something is wrong
          if (savedBoard.data && historyLength === 0) {
            logDebug(`Warning: Board saved but history is empty. Data structure: ${JSON.stringify(savedBoard.data)}`);
          }
        } else {
          throw new Error(savedBoard.error || 'Failed to save board');
        }
      } catch (error) {
        throw new Error(`API error: ${error}`);
      }

    } catch (error) {
      console.error('Error saving to server:', error);
      logDebug(`Error saving to server: ${error}`);
    }
  };
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const point = { x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY };
    logDebug(`startDrawing at ${JSON.stringify(point)}`);

    if (currentTool === 'text') {
      setTextInput({
        text: '',
        position: point,
        isEditing: true
      });
      e.preventDefault();
      return;
    }

    if (currentTool === 'select') {
      setSelectionRect({ start: point, end: point });
      return;
    }

    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        setBaseImage(ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height));
      }
    }

    setIsDrawing(true);
    setStartPoint(point);
    setLastPoint(point);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const currentPoint = { x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY };

    if (currentTool === 'select' && selectionRect) {
      setSelectionRect({ ...selectionRect, end: currentPoint });
      return;
    }

    if (!isDrawing || !startPoint || !canvasRef.current || !baseImage) return;

    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    if (currentTool !== 'pencil') {
      ctx.putImageData(baseImage, 0, 0);
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.globalAlpha = opacity;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (currentTool) {
      case 'pencil':
        ctx.beginPath();
        ctx.moveTo(lastPoint!.x, lastPoint!.y);
        ctx.lineTo(currentPoint.x, currentPoint.y);
        ctx.stroke();
        setLastPoint(currentPoint);
        break;

      case 'line':
        ctx.beginPath();
        ctx.moveTo(startPoint.x, startPoint.y);
        ctx.lineTo(currentPoint.x, currentPoint.y);
        ctx.stroke();
        break;

      case 'rectangle':
        ctx.beginPath();
        ctx.rect(
          startPoint.x,
          startPoint.y,
          currentPoint.x - startPoint.x,
          currentPoint.y - startPoint.y
        );
        ctx.stroke();
        break;

      case 'circle':
        ctx.beginPath();
        const radius = Math.sqrt(
          Math.pow(currentPoint.x - startPoint.x, 2) +
          Math.pow(currentPoint.y - startPoint.y, 2)
        );
        ctx.arc(startPoint.x, startPoint.y, radius, 0, 2 * Math.PI);
        ctx.stroke();
        break;
    }
  };

  const emitDrawing = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        try {
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          getSocket().emit('draw', imageData);
          logDebug('Emitted drawing to socket');
        } catch (e) {
          console.error('Error emitting drawing:', e);
          logDebug(`Error emitting drawing: ${e}`);
        }
      }
    }
  };

  const stopDrawing = () => {
    if (!isDrawing) return;

    logDebug('Stopping drawing and saving state');
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        try {
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          addToHistory(imageData);
          saveToServer(imageData);
          logDebug('Drawing stopped and saved to server');
        } catch (e) {
          console.error('Error saving drawing:', e);
          logDebug(`Error saving drawing: ${e}`);
        }
      }
    }

    setIsDrawing(false);
    setStartPoint(null);
    setLastPoint(null);

    emitDrawing();
  };

  const commitText = (text: string) => {
    if (!text.trim() || !textInput || !canvasRef.current) return;

    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    ctx.font = `${size}px Arial`;
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';

    ctx.fillText(text, textInput.position.x, textInput.position.y);
    logDebug(`Text committed: ${text}`);

    if (canvasRef.current) {
      const imageData = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
      addToHistory(imageData);
      saveToServer(imageData);
    }

    setTextInput(null);
  };

  const handleManualSave = () => {
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        try {
          const imageData = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
          saveToServer(imageData);
          logDebug('Manual save triggered');
        } catch (e) {
          console.error('Error during manual save:', e);
          logDebug(`Error during manual save: ${e}`);
        }
      }
    }
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        style={{
          cursor: getCursorStyle(),
          border: '2px solid #ddd',
          backgroundColor: '#ffffff'
        }}
        className="w-full h-full absolute top-0 left-0"
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
      />
      {textInput?.isEditing && (
        <div
          className="fixed z-50"
          style={{
            left: `${textInput.position.x}px`,
            top: `${textInput.position.y}px`,
          }}
        >
          <input
            type="text"
            autoFocus
            className="min-w-[100px] bg-white border border-gray-300 px-2 py-1 rounded shadow-sm outline-none"
            style={{
              fontSize: `${size}px`,
              color: color,
            }}
            value={textInput.text}
            onChange={(e) => setTextInput({ ...textInput, text: e.target.value })}
            onBlur={() => {
              if (textInput.text.trim()) {
                commitText(textInput.text);
              } else {
                setTextInput(null);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && textInput.text.trim()) {
                commitText(textInput.text);
              }
              if (e.key === 'Escape') {
                setTextInput(null);
              }
            }}
          />
        </div>
      )}
      {selectionRect && (
        <div
          className="absolute border-2 border-blue-500 bg-blue-50 bg-opacity-10 pointer-events-none"
          style={{
            left: Math.min(selectionRect.start.x, selectionRect.end.x),
            top: Math.min(selectionRect.start.y, selectionRect.end.y),
            width: Math.abs(selectionRect.end.x - selectionRect.start.x),
            height: Math.abs(selectionRect.end.y - selectionRect.start.y),
          }}
        />
      )}
      {isLoading && (
        <div className="fixed top-0 left-0 w-full h-full flex items-center justify-center bg-white bg-opacity-75 z-50">
          <div className="text-xl">Loading canvas...</div>
        </div>
      )}
      <div className="fixed bottom-4 right-4 bg-white border border-gray-300 rounded p-2 shadow-md max-w-xs max-h-60 overflow-auto text-xs opacity-80 z-50">
        <div className="flex justify-between mb-2">
          <h4 className="font-bold">Debug Info:</h4>
          <button
            onClick={handleManualSave}
            className="bg-blue-500 text-white px-2 py-1 rounded text-xs"
          >
            Save Now
          </button>
        </div>
        <pre className="text-xs">{debug.join('\n')}</pre>
      </div>
      <div className="fixed bottom-4 left-4 bg-black/50 text-white p-2 rounded text-xs max-w-xs max-h-40 overflow-auto">
        {debug.map((msg, i) => (
          <div key={i}>{msg}</div>
        ))}
      </div>
    </>
  );
}
