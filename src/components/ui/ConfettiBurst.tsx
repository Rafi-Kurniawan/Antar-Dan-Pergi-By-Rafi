import React from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '../../store/useAppStore';

const PARTICLES = [
  { id: 1, icon: '🥬', x: -110, y: -90, rot: -35, delay: 0 },
  { id: 2, icon: '🌶️', x: -60, y: -120, rot: 45, delay: 0.06 },
  { id: 3, icon: '🥕', x: 0, y: -135, rot: -20, delay: 0.1 },
  { id: 4, icon: '🌿', x: 65, y: -115, rot: 55, delay: 0.04 },
  { id: 5, icon: '🍅', x: 115, y: -85, rot: -45, delay: 0.09 },
  { id: 6, icon: '🥬', x: -85, y: -60, rot: 30, delay: 0.14 },
  { id: 7, icon: '🌶️', x: 90, y: -55, rot: -60, delay: 0.12 },
  { id: 8, icon: '🌿', x: 25, y: -95, rot: 25, delay: 0.08 },
];

export const ConfettiBurst: React.FC = () => {
  const reducedMotion = useAppStore((s) => s.accessibility.reducedMotion);

  if (reducedMotion) return null;

  return (
    <div className="pointer-events-none relative flex items-center justify-center h-4">
      {PARTICLES.map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 1, scale: 0.5, x: 0, y: 0, rotate: 0 }}
          animate={{
            opacity: [1, 1, 0],
            scale: [0.6, 1.25, 0.9],
            x: p.x,
            y: [0, p.y, p.y + 45],
            rotate: p.rot,
          }}
          transition={{ duration: 1.4, delay: p.delay, ease: 'easeOut' }}
          className="absolute text-2xl select-none"
        >
          {p.icon}
        </motion.span>
      ))}
    </div>
  );
};
