import { motion } from 'motion/react';
import SplitText from '../motion/SplitText';

export default function PageHeader({ icon: Icon, eyebrow, title, text, actions }) {
  return (
    <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <motion.p initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }} className="badge glass !rounded-full text-primary">
          {Icon && <Icon className="size-3.5" />}
          <span>{eyebrow}</span>
        </motion.p>
        <h1 className="display mt-4 break-words text-[clamp(2.4rem,6vw,4.4rem)] text-foreground"><SplitText parts={[title]} /></h1>
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }} className="mt-3 max-w-xl text-muted-foreground sm:text-lg">{text}</motion.p>
      </div>
      {actions && <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.3 }} className="flex flex-wrap items-center gap-3">{actions}</motion.div>}
    </header>
  );
}
