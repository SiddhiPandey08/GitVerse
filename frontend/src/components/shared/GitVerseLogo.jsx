export default function GitVerseLogo({ className = "", iconClassName = "w-8 h-8", showName = true }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg
        className={iconClassName}
        viewBox="0 0 16 16"
        fill="none"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="7" y="8" width="2" height="6" fill="var(--accent-secondary)" />
        <rect x="4" y="5" width="3" height="3" fill="var(--accent-secondary)" />
        <rect x="9" y="4" width="4" height="3" fill="var(--accent-primary)" />
        <rect x="5" y="13" width="6" height="2" fill="var(--accent-warm)" />
        <rect x="3" y="4" width="3" height="2" fill="var(--accent-secondary)" />
        <rect x="10" y="2" width="2" height="3" fill="var(--accent-primary)" />
      </svg>
      {showName && <span className="font-pixel font-bold">GitVerse</span>}
    </span>
  );
}
