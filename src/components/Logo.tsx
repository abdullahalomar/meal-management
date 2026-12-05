// The app logo (same artwork as src/app/icon.svg, which is also the favicon)
export function Logo({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`shrink-0 ${className}`} aria-hidden>
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#10b981" />
          <stop offset="1" stopColor="#047857" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill="url(#logo-g)" />
      <g fill="none" stroke="#ecfdf5" strokeWidth="2.6" strokeLinecap="round" opacity=".85">
        <path d="M24 9c-2.5 2.5 2.5 4.5 0 7" />
        <path d="M32 7c-2.5 2.5 2.5 4.5 0 7" />
        <path d="M40 9c-2.5 2.5 2.5 4.5 0 7" />
      </g>
      <path d="M15 33c1.5-8 9-13 17-13s15.5 5 17 13z" fill="#fef3c7" />
      <path d="M11 32h42a21 19 0 0 1-42 0z" fill="#fff" />
      <rect x="24" y="49" width="16" height="5" rx="2.5" fill="#fff" />
      <path d="M24 39.5l5.5 5.5 11-11" fill="none" stroke="#059669" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
