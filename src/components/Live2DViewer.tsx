import React, { useEffect, useRef } from 'react';
import '../pixi-setup';
import * as PIXI from 'pixi.js';
import { Live2DModel } from 'pixi-live2d-display/cubism4';

interface Live2DViewerProps {
  modelUrl: string;
  width?: number;
  height?: number;
  emotion?: string;
  isSleeping?: boolean;
}

export const Live2DViewer: React.FC<Live2DViewerProps> = ({ 
  modelUrl, 
  width = 160, 
  height = 160, 
  emotion,
  isSleeping
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<PIXI.Application | null>(null);
  const modelRef = useRef<Live2DModel | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    let isMounted = true;

    const initLive2D = async () => {
      // Create PIXI App
      const app = new PIXI.Application({
        autoStart: true,
        backgroundAlpha: 0,
        width,
        height,
        resolution: window.devicePixelRatio || 1,
      });
      appRef.current = app;
      
      if (containerRef.current) {
        const canvas = app.view as HTMLCanvasElement;
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.style.objectFit = 'contain';
        containerRef.current.appendChild(canvas);
      }

      try {
        // Load the model
        const model = await Live2DModel.from(modelUrl);
        
        if (!isMounted || !app.stage) {
          model.destroy();
          return;
        }

        modelRef.current = model;

        app.stage.addChild(model as unknown as PIXI.DisplayObject);

        // Fit the model to the canvas
        const scaleX = width / model.width;
        const scaleY = height / model.height;
        const scale = Math.min(scaleX, scaleY) * 1.5;
        model.scale.set(scale); // Scale up a bit to fill the circle
        
        // Center the model
        model.x = (width - model.width) / 2;
        model.y = (height - model.height) / 2 + 20; // Adjust Y to center the face

      } catch (error) {
        console.error("Failed to load Live2D model:", error);
      }
    };

    initLive2D();

    return () => {
      isMounted = false;
      if (appRef.current) {
        appRef.current.destroy(true, { children: true });
        appRef.current = null;
      }
    };
  }, [modelUrl, width, height]);

  useEffect(() => {
    if (modelRef.current) {
      try {
        if (isSleeping || emotion === '[BORED]') {
          modelRef.current.motion('Idle');
          modelRef.current.expression('Exp6'); 
        } else if (emotion === '[HAPPY]') {
          modelRef.current.expression('Exp1');
        } else if (emotion === '[PROUD]') {
          modelRef.current.expression('Exp3');
        } else if (emotion === '[ANGRY]' || emotion === '[DORO_VIRUS]') {
          modelRef.current.expression('Exp2');
        } else if (emotion === '[NAUGHTY]') {
          modelRef.current.expression('TongueOut');
        } else if (emotion === '[SHOCK]') {
          modelRef.current.expression('Exp4');
        } else {
          modelRef.current.expression('Exp5');
        }
      } catch (e) {
        console.warn("Expression/Motion not found", e);
      }
    }
  }, [emotion, isSleeping]);

  return <div ref={containerRef} style={{ width: '100%', height: '100%', pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }} />;
};
