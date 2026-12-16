// Monochrome menu icon (inherits currentColor like Decky's other icons).
// The colored version for the README lives in assets/logo.svg.
export const Logo = () => (
  <svg viewBox="0 0 64 64" width="1em" height="1em" fill="currentColor" aria-hidden="true">
    <defs>
      <mask id="decklocal-badge-cutout">
        <rect width="64" height="64" fill="#fff" />
        <circle cx="47" cy="47" r="12" fill="#000" />
        <path d="M43.5 47l2.5 2.5 4.5-5" fill="none" stroke="#000" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </mask>
    </defs>
    <g mask="url(#decklocal-badge-cutout)">
      <rect x="21" y="9" width="30" height="36" rx="4" fill="none" stroke="currentColor" strokeWidth="3" opacity=".4" />
      <rect x="15" y="14" width="30" height="36" rx="4" fill="none" stroke="currentColor" strokeWidth="3" opacity=".7" />
      <rect x="9" y="19" width="30" height="36" rx="4" />
      <circle cx="47" cy="47" r="8" />
    </g>
  </svg>
);
