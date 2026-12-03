// The loop with a leaf closing it. Spins a quarter turn when its link is hovered.
export default function Logo({ className = 'size-9' }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={`${className} transition-transform duration-700 ease-[var(--ease-out)] group-hover:rotate-90`} aria-hidden="true">
      <path d="M22.5 10.2A9 9 0 1 0 25 16" stroke="url(#logo-heat)" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M25.6 5.4c.6 4-1 6.6-5 7.2-.5-3.9 1.2-6.6 5-7.2Z" fill="#c9e56a" />
      <defs>
        <linearGradient id="logo-heat" x1="4" y1="6" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ff6b3d" /><stop offset=".4" stopColor="#ffb42e" /><stop offset=".7" stopColor="#c9e56a" /><stop offset="1" stopColor="#2cc07a" />
        </linearGradient>
      </defs>
    </svg>
  );
}
