import { Link } from 'react-router-dom';
import { Clock, MapPin } from 'lucide-react';
import { ExpiryBadge, StatusBadge, WindowMeter } from '../../components/StatusBadge';
import Reveal from '../../components/motion/Reveal.jsx';
import TiltCard from '../../components/motion/TiltCard.jsx';
import { formatDate, formatTimeRemaining } from '../../utils/format';

export default function LiveFeedCard({ item, index }) {
  const timeInfo = formatTimeRemaining(item.expiry_at);
  return (
    <Reveal delay={index * 0.1}>
      <TiltCard as="article" className="card border-heat flex h-full flex-col p-6">
        <div className="flex items-start justify-between gap-3">
          <h3 className="heading text-xl">{item.food_name}</h3>
          <StatusBadge status={item.status} />
        </div>
        <p className="display mt-4 text-3xl text-primary">{item.available_quantity || item.quantity_available} <span className="heading text-base text-muted-foreground">{item.unit}</span></p>
        <div className="mt-4 space-y-2.5"><WindowMeter timeInfo={timeInfo} /><ExpiryBadge timeInfo={timeInfo} /></div>
        <div className="mt-4 flex-1 space-y-2 text-sm text-muted-foreground">
          <p className="flex items-start gap-2 font-medium text-foreground"><MapPin className="mt-0.5 size-4 shrink-0 text-primary" />{item.location}</p>
          <p className="flex items-center gap-2"><Clock className="size-4 shrink-0" />Expires {formatDate(item.expiry_at)}</p>
        </div>
        <Link to="/ngo" className="btn btn-primary mt-6 w-full">Claim This Donation</Link>
      </TiltCard>
    </Reveal>
  );
}
