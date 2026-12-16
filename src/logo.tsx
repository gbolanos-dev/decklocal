// Monochrome menu icon (inherits currentColor like Decky's other icons).
// The colored version for the README lives in assets/logo.svg.
export const Logo = () => (
  <svg viewBox="0 0 64 64" width="1em" height="1em" fill="currentColor" aria-hidden="true">
    <defs>
      <mask id="decklocal-ring">
        <rect width="64" height="64" fill="#fff" />
        <circle cx="47" cy="47" r="12" fill="#000" />
      </mask>
      <mask id="decklocal-check">
        <rect width="64" height="64" fill="#fff" />
        <path d="M42.5 47l3.5 3.5 6-7" fill="none" stroke="#000" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </mask>
    </defs>
    <g mask="url(#decklocal-ring)">
      <rect x="21" y="9" width="30" height="36" rx="4" fill="none" stroke="currentColor" strokeWidth="3" opacity=".45" />
      <rect x="15" y="14" width="30" height="36" rx="4" fill="none" stroke="currentColor" strokeWidth="3" opacity=".75" />
      <rect x="9" y="19" width="30" height="36" rx="4" />
    </g>
    <circle cx="47" cy="47" r="9" mask="url(#decklocal-check)" />
  </svg>
);
