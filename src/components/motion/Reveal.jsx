import { motion } from 'motion/react';

const EASE = [0.16, 1, 0.3, 1];

// Fades and lifts into place the first time it enters the viewport.
export default function Reveal({ as = 'div', delay = 0, y = 28, x = 0, scale = 1, className, children, ...rest }) {
  const Tag = motion[as];
  return (
    <Tag
      initial={{ opacity: 0, y, x, scale }}
      whileInView={{ opacity: 1, y: 0, x: 0, scale: 1 }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.8, delay, ease: EASE }}
      className={className}
      {...rest}
    >
      {children}
    </Tag>
  );
}
