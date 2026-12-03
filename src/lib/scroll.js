// Shared handle to the smooth scroller so modals can pause it.
let lenis = null;
let locks = 0;

export const setScroller = (instance) => {
  lenis = instance;
  if (lenis && locks > 0) lenis.stop();
};

export const lockScroll = () => {
  locks += 1;
  lenis?.stop();
  document.documentElement.style.overflow = 'clip';
  return () => {
    locks = Math.max(0, locks - 1);
    if (locks === 0) {
      lenis?.start();
      document.documentElement.style.overflow = '';
    }
  };
};

export const scrollToTop = (immediate = false) => {
  if (lenis) lenis.scrollTo(0, { immediate, force: true });
  else window.scrollTo({ top: 0, behavior: immediate ? 'instant' : 'smooth' });
};
