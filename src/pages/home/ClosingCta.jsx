import { Link } from 'react-router-dom';
import { ArrowRight, Award } from 'lucide-react';
import Magnetic from '../../components/motion/Magnetic.jsx';
import Reveal from '../../components/motion/Reveal.jsx';
import SplitText from '../../components/motion/SplitText.jsx';

export default function ClosingCta({ isSignedIn, isReceiver }) {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <Reveal scale={0.96} y={40}>
        <div className="relative isolate overflow-hidden rounded-[2.5rem] bg-saffron px-6 py-16 text-ink sm:px-14 md:py-24">
          <span aria-hidden="true" className="morph absolute -right-28 -top-36 -z-10 size-64 sm:-right-24 sm:-top-28 sm:size-[26rem] bg-ember" />
          <span aria-hidden="true" className="morph absolute -bottom-36 right-20 -z-10 size-56 sm:-bottom-44 sm:right-24 sm:size-[24rem] bg-pistachio" style={{ animationDelay: '-6s' }} />
          <span aria-hidden="true" className="morph absolute -bottom-28 -right-28 -z-10 size-56 sm:-bottom-32 sm:-right-32 sm:size-80 bg-leaf" style={{ animationDelay: '-10s' }} />
          <p className="badge bg-ink text-pistachio"><Award className="size-4" />Join 50+ Local Partners</p>
          <h2 className="display mt-6 max-w-3xl text-[clamp(2.4rem,6.4vw,5.4rem)]"><SplitText inView parts={['Ready to eliminate food waste in your community?']} /></h2>
          <p className="mt-6 max-w-xl text-lg font-medium">Whether you are a chef with surplus catering or an NGO feeding families, registration takes less than 2 minutes.</p>
          <div className="mt-9">
            <Magnetic>
              <Link to={isSignedIn ? (isReceiver ? '/ngo' : '/provider') : '/auth'} className="btn btn-lg bg-ink text-on-ink [--spot:#0d8552]">
                <span>{isSignedIn ? 'Go to Your Dashboard' : 'Get Started Now'}</span><ArrowRight />
              </Link>
            </Magnetic>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
