import { useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { useFinePointer } from '../../hooks/useMediaQuery';

// 3D tilt plus a cursor-following light. Falls back to a plain element.
export default function TiltCard({ as = 'div', max = 6, className = '', style, children, ...rest }) {
  const Tag = motion[as];
  const ref = useRef(null);
  const fine = useFinePointer();
  const reduced = useReducedMotion();
  const active = fine && !reduced;
  const spring = { stiffness: 180, damping: 18, mass: 0.5 };
  const rotateX = useSpring(useMotionValue(0), spring);
  const rotateY = useSpring(useMotionValue(0), spring);

  const onMove = (e) => {
    if (!active) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    rotateX.set((0.5 - py) * max * 2);
    rotateY.set((px - 0.5) * max * 2);
    ref.current.style.setProperty('--mx', `${px * 100}%`);
    ref.current.style.setProperty('--my', `${py * 100}%`);
  };
  const reset = () => { rotateX.set(0); rotateY.set(0); };

  return (
    <Tag
      ref={ref}
      style={{ rotateX, rotateY, transformPerspective: 900, ...style }}
      onPointerMove={onMove}
      onPointerLeave={reset}
      className={`lit ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
