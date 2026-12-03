import { Clock, MapPin } from 'lucide-react';
import { motion } from 'motion/react';
import { ExpiryBadge, StatusBadge, WindowMeter } from './StatusBadge';
import TiltCard from './motion/TiltCard.jsx';
import FadeImage from './ui/FadeImage.jsx';
import { formatDate } from '../utils/format';

// One listing, shared by the provider and receiver dashboards.
export default function FoodCard({ item, timeInfo, imageSrc, index = 0, locationActions, footer }) {
  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 34, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.2 } }}
      transition={{ duration: 0.55, delay: Math.min(index, 8) * 0.05, ease: [0.16, 1, 0.3, 1] }}
    >
      <TiltCard as="article" max={4} className="card border-heat group flex h-full flex-col overflow-hidden">
        {imageSrc && (
          <div className="p-2.5 pb-0">
            <div className="overflow-hidden rounded-[1.25rem]">
              <FadeImage src={imageSrc} alt={item.food_name} loading="lazy" className="h-44 transition-transform duration-[1s] ease-[var(--ease-out)] group-hover:scale-[1.06]" />
            </div>
          </div>
        )}
        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h3 className="heading min-w-0 break-words text-xl">{item.food_name}</h3>
            <StatusBadge status={item.status} />
          </div>
          <p className="display mt-3 text-3xl text-primary">{item.available_quantity || item.quantity_available} <span className="heading text-base text-muted-foreground">{item.unit}</span></p>

          <div className="mt-4 space-y-2.5">
            <WindowMeter timeInfo={timeInfo} />
            <ExpiryBadge timeInfo={timeInfo} />
          </div>

          <div className="mt-5 flex-1 space-y-2.5 border-t pt-4 text-[0.9375rem] text-muted-foreground">
            <p className="flex items-start gap-2.5 font-medium text-foreground"><MapPin className="mt-1 size-4 shrink-0 text-primary" /><span className="min-w-0 break-words">{item.location}</span></p>
            {locationActions}
            <p className="flex items-start gap-2.5"><Clock className="mt-1 size-4 shrink-0" /><span>Pickup deadline: <strong className="text-foreground">{formatDate(item.pickup_deadline)}</strong></span></p>
            {item.description && <p className="line-clamp-2 rounded-xl bg-muted/70 px-3.5 py-2.5">{item.description}</p>}
          </div>
          {footer && <div className="mt-5">{footer}</div>}
        </div>
      </TiltCard>
    </motion.div>
  );
}
