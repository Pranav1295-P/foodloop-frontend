import { useState } from 'react';
import { motion } from 'motion/react';

// Reserves its space, shimmers while loading, then unmasks. The mask starts only
// after load: a fully clipped image never counts as visible to loading="lazy".
export default function FadeImage({ src, alt, className = '', imgClassName = '', ...rest }) {
  const [state, setState] = useState('loading');
  return (
    <div className={`${className.includes("absolute") ? "" : "relative"} overflow-hidden ${className}`}>
      {state !== 'ready' && <div className={`absolute inset-0 ${state === 'loading' ? 'skeleton !rounded-none' : 'bg-muted'}`} />}
      {state !== 'failed' && (
        <motion.img
          src={src}
          alt={alt}
          decoding="async"
          onLoad={() => setState('ready')}
          onError={() => setState('failed')}
          initial={{ opacity: 0, scale: 1.15 }}
          animate={state === 'ready' ? { opacity: 1, clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'], scale: 1 } : undefined}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], opacity: { duration: 0.01 } }}
          className={`h-full w-full object-cover ${imgClassName}`}
          {...rest}
        />
      )}
      {state === 'failed' && <span className="absolute inset-0 grid place-items-center text-sm text-muted-foreground">Photo unavailable</span>}
    </div>
  );
}
