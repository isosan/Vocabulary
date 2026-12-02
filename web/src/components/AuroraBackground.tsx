export function AuroraBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Subtle warm top daylight / desk-lamp wash */}
      <div
        className="absolute left-1/2 top-0 h-[420px] w-[960px] -translate-x-1/2 -translate-y-1/3 rounded-full blur-[110px]"
        style={{
          background:
            'radial-gradient(circle, var(--accent) 0%, transparent 72%)',
          opacity: 0.06,
        }}
      />

      {/* Ultra-fine archival paper grain */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.028]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="paper-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.8"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#paper-grain)" />
      </svg>
    </div>
  );
}
