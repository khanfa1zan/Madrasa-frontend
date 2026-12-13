"use client";

import { useEffect, useRef } from "react";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";

interface AnimatedNumberProps {
  value: number;
  format?: (val: number) => string;
  duration?: number;
  className?: string;
}

const defaultFormat = (val: number) => Math.round(val).toString();

/**
 * Smoothly interpolates numeric values without triggering React re-renders
 * per animation frame, and respects `prefers-reduced-motion`.
 */
export default function AnimatedNumber({
  value,
  format = defaultFormat,
  duration = 0.55,
  className = "",
}: AnimatedNumberProps) {
  const shouldReduceMotion = useReducedMotion();
  const motionValue = useMotionValue(0);
  const spanRef = useRef<HTMLSpanElement>(null);
  const formatRef = useRef(format);

  useEffect(() => {
    formatRef.current = format;
  }, [format]);

  useEffect(() => {
    if (shouldReduceMotion) {
      motionValue.set(value);
      if (spanRef.current) {
        spanRef.current.textContent = formatRef.current(value);
      }
      return;
    }

    const controls = animate(motionValue, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        if (spanRef.current) {
          spanRef.current.textContent = formatRef.current(Math.round(latest));
        }
      },
    });

    return () => {
      controls.stop();
    };
  }, [value, duration, motionValue, shouldReduceMotion]);

  return (
    <span ref={spanRef} className={`tabular-nums ${className}`}>
      {format(value)}
    </span>
  );
}
