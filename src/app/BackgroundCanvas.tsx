"use client";

import { useEffect, useRef } from "react";

const numSides = 9;
const lineThickness = 2;
const spinSpeed = 15;

const minShadowBlur = 5;
const maxShadowBlur = 40;

const padding = 12;

// The nonagon moves slowly enough that higher frame rates look the same.
const minFrameInterval = 1000 / 30;

function drawNonagon(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  vertices: Array<{ x: number; y: number }>,
  centerX: number,
  centerY: number,
  radius: number,
  rotation: number,
  shadowBlur: number,
) {
  ctx.strokeStyle = "red";
  ctx.lineWidth = lineThickness;
  ctx.shadowColor = "red";
  ctx.shadowBlur = shadowBlur;

  for (let i = 0; i < numSides; i++) {
    const angle = ((2 * Math.PI) / numSides) * i - Math.PI / 2 + rotation;
    vertices[i].x = centerX + radius * Math.cos(angle);
    vertices[i].y = centerY + radius * Math.sin(angle);
  }

  ctx.beginPath();
  for (let i = 0; i < numSides - 1; i++) {
    for (let j = i + 1; j < numSides; j++) {
      ctx.moveTo(vertices[i].x, vertices[i].y);
      ctx.lineTo(vertices[j].x, vertices[j].y);
    }
  }
  ctx.closePath();
  ctx.stroke();
}

export default function BackgroundCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenCanvasRef = useRef<OffscreenCanvas>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    if (!offscreenCanvasRef.current) {
      try {
        offscreenCanvasRef.current = canvas.transferControlToOffscreen();
      } catch (error) {
        reportError(error);
        // Return a no-op cleanup so all code paths consistently return one
        return () => {};
      }
    }
    const offscreenCanvas = offscreenCanvasRef.current;
    const ctx = offscreenCanvas.getContext("2d")!;

    const vertices: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < numSides; i++) {
      vertices[i] = { x: 0, y: 0 };
    }

    let cssWidth: number;
    let cssHeight: number;
    let dpr: number;
    function resizeCanvas() {
      dpr = window.devicePixelRatio || 1;

      cssWidth = window.innerWidth;
      cssHeight = window.innerHeight;

      offscreenCanvas.width = cssWidth * dpr;
      offscreenCanvas.height = cssHeight * dpr;

      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;

      ctx.scale(dpr, dpr);
    }

    function draw(timestamp: number) {
      ctx.clearRect(0, 0, cssWidth, cssHeight);

      const size = Math.min(cssWidth, cssHeight) / 2 - padding * 2;
      const rotation = (spinSpeed * timestamp) / 1000000;
      const scale = (Math.sin(timestamp / 5000) + 1) / 2;
      const shadowBlur =
        Math.floor(scale * (maxShadowBlur - minShadowBlur)) + minShadowBlur;
      drawNonagon(
        ctx,
        vertices,
        cssWidth / 2,
        cssHeight / 2,
        size,
        rotation,
        shadowBlur,
      );
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let lastDrawnAt = -Infinity;

    function animate(timestamp: number) {
      // Allow a little slack so that frames arriving slightly early on 60Hz
      // displays aren't skipped.
      if (timestamp - lastDrawnAt >= minFrameInterval - 2) {
        draw(timestamp);
        lastDrawnAt = timestamp;
      }

      // For reduced motion, stop after drawing a single frame.
      if (!reducedMotion.matches) {
        frame = requestAnimationFrame(animate);
      }
    }

    // Draw right away and restart the animation if it should be running.
    function restart() {
      cancelAnimationFrame(frame);
      lastDrawnAt = -Infinity;
      frame = requestAnimationFrame(animate);
    }

    function handleResize() {
      // This clears the canvas, so it needs to be redrawn.
      resizeCanvas();
      restart();
    }

    handleResize();
    window.addEventListener("resize", handleResize);
    reducedMotion.addEventListener("change", restart);

    const fadeInFrame = requestAnimationFrame(() => {
      canvas.classList.add("opacity-15");
      canvas.classList.remove("opacity-0");
    });

    return () => {
      window.removeEventListener("resize", handleResize);
      reducedMotion.removeEventListener("change", restart);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(fadeInFrame);
    };
  }, []);

  return (
    <canvas
      className="fixed z-[-1] opacity-0 transition-opacity duration-[5s] ease-in-out"
      ref={canvasRef}
    />
  );
}
