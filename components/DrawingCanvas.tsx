import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import { Eraser, Pencil, RotateCcw, Grid, Magnet, Minus } from 'lucide-react';

interface DrawingCanvasProps {
  onInteract: () => void;
}

export interface DrawingCanvasHandle {
  getImageData: () => string | null;
  clearCanvas: () => void;
}

type Tool = 'pencil' | 'line' | 'eraser';

const DrawingCanvas = forwardRef<DrawingCanvasHandle, DrawingCanvasProps>(({ onInteract }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState<Tool>('pencil');
  const [color, setColor] = useState('#2563eb'); // Blue-600
  const [ctx, setCtx] = useState<CanvasRenderingContext2D | null>(null);
  
  // Line Tool State
  const snapshotRef = useRef<ImageData | null>(null);
  const startPosRef = useRef<{x: number, y: number} | null>(null);
  
  // Smart Features
  const [showGrid, setShowGrid] = useState(true);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const GRID_SIZE = 40;

  useEffect(() => {
    initCanvas();
  }, [showGrid]); // Re-init when grid toggles to redraw background

  const initCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const context = canvas.getContext('2d');
      if (context) {
        context.lineCap = 'round';
        context.lineJoin = 'round';
        // Fill white background
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        if (showGrid) {
          drawGrid(context, canvas.width, canvas.height);
        }

        setCtx(context);
      }
    }
  };

  const drawGrid = (context: CanvasRenderingContext2D, width: number, height: number) => {
    context.save();
    context.strokeStyle = '#e2e8f0'; // slate-200
    context.lineWidth = 1;
    
    for (let x = 0; x <= width; x += GRID_SIZE) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, height);
      context.stroke();
    }

    for (let y = 0; y <= height; y += GRID_SIZE) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(width, y);
      context.stroke();
    }
    context.restore();
  };

  // Expose methods to parent
  useImperativeHandle(ref, () => ({
    getImageData: () => {
      return canvasRef.current?.toDataURL('image/png') || null;
    },
    clearCanvas: () => {
      initCanvas();
    }
  }));

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (!ctx || !canvasRef.current) return;
    onInteract();
    setIsDrawing(true);
    const { x, y } = getCoordinates(e);
    
    // Configure Context based on Tool
    if (tool === 'eraser') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 20;
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
    }

    if (tool === 'line') {
      snapshotRef.current = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
      startPosRef.current = { x, y };
    } else {
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !ctx) return;
    const { x, y } = getCoordinates(e);

    if (tool === 'line') {
       if (snapshotRef.current && startPosRef.current) {
         // Restore previous state (erases the temporary line from previous frame)
         ctx.putImageData(snapshotRef.current, 0, 0);
         // Draw new line
         ctx.beginPath();
         ctx.moveTo(startPosRef.current.x, startPosRef.current.y);
         ctx.lineTo(x, y);
         ctx.stroke();
       }
    } else {
       // Pencil or Eraser
       ctx.lineTo(x, y);
       ctx.stroke();
    }
  };

  const stopDrawing = () => {
    if (ctx && tool !== 'line') {
      ctx.closePath();
    }
    setIsDrawing(false);
    snapshotRef.current = null;
    startPosRef.current = null;
  };

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let x = (clientX - rect.left) * scaleX;
    let y = (clientY - rect.top) * scaleY;

    // Smart Snap Logic
    if (snapToGrid) {
      x = Math.round(x / GRID_SIZE) * GRID_SIZE;
      y = Math.round(y / GRID_SIZE) * GRID_SIZE;
    }

    return { x, y };
  };

  return (
    <div className="flex flex-col items-center w-full max-w-2xl mx-auto">
      <div className="flex justify-between w-full mb-2 px-1">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">绘图板</span>
        <div className="flex gap-2">
           <button 
             onClick={() => setShowGrid(!showGrid)}
             className={`flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors ${showGrid ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}
           >
             <Grid size={14} /> 网格
           </button>
           <button 
             onClick={() => {
                setSnapToGrid(!snapToGrid);
                if (!snapToGrid) setShowGrid(true); // Auto-enable grid visuals if snapping is on
             }}
             className={`flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors ${snapToGrid ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}
           >
             <Magnet size={14} /> 吸附
           </button>
        </div>
      </div>

      {/* Canvas Container */}
      <div className="relative w-full aspect-square bg-white rounded-xl shadow-inner border-2 border-slate-200 overflow-hidden touch-none">
        <canvas
          ref={canvasRef}
          width={800}
          height={800}
          className={`w-full h-full touch-none ${snapToGrid ? 'cursor-crosshair' : 'cursor-crosshair'}`}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-4 mt-4 p-2 bg-white rounded-full shadow-lg border border-slate-100">
        <button
          onClick={() => { setTool('pencil'); setColor('#2563eb'); }}
          className={`p-3 rounded-full transition-all ${tool === 'pencil' ? 'bg-blue-100 text-blue-600 ring-2 ring-blue-300' : 'text-slate-400 hover:text-slate-600'}`}
          title="画笔"
        >
          <Pencil size={20} />
        </button>

        <button
          onClick={() => { setTool('line'); setColor('#2563eb'); }}
          className={`p-3 rounded-full transition-all ${tool === 'line' ? 'bg-blue-100 text-blue-600 ring-2 ring-blue-300' : 'text-slate-400 hover:text-slate-600'}`}
          title="直线工具"
        >
          <Minus size={20} />
        </button>
        
        <button
          onClick={() => { setTool('eraser'); }}
          className={`p-3 rounded-full transition-all ${tool === 'eraser' ? 'bg-slate-100 text-slate-700 ring-2 ring-slate-300' : 'text-slate-400 hover:text-slate-600'}`}
          title="橡皮擦"
        >
          <Eraser size={20} />
        </button>

        <div className="w-px h-6 bg-slate-200 mx-2" />

        <button
          onClick={() => initCanvas()}
          className="p-3 rounded-full text-red-500 hover:bg-red-50 transition-all"
          title="清空"
        >
          <RotateCcw size={20} />
        </button>
      </div>
      
      {snapToGrid && (
        <div className="mt-2 text-xs text-indigo-500 font-medium animate-pulse">
           ✨ 精确模式：顶点自动吸附到网格交叉点
        </div>
      )}
    </div>
  );
});

DrawingCanvas.displayName = 'DrawingCanvas';

export default DrawingCanvas;