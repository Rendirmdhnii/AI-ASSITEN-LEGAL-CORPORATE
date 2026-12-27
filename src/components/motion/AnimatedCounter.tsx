"use client";

import React, { useEffect, useState } from "react";
import { animate, useMotionValue } from "framer-motion";

interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  duration?: number;
  className?: string;
}

export function AnimatedCounter({
  value,
  suffix = "",
  duration = 0.75,
  className = "",
}: AnimatedCounterProps) {
  const mv = useMotionValue(0);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const controls = animate(mv, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [mv, value, duration]);

  return (
    <span className={className}>
      {display}
      {suffix}
    </span>
  );
}
