import React from 'react';

const PETALS = [
  { left: '6%', duration: '18s', delay: '-2s', size: 11, color: '#FBCFE8' },
  { left: '19%', duration: '23s', delay: '-9s', size: 9, color: '#FED7AA' },
  { left: '34%', duration: '20s', delay: '-4s', size: 12, color: '#FDE68A' },
  { left: '49%', duration: '25s', delay: '-14s', size: 10, color: '#FBCFE8' },
  { left: '64%', duration: '19s', delay: '-7s', size: 11, color: '#CCFBF1' },
  { left: '78%', duration: '22s', delay: '-11s', size: 10, color: '#FED7AA' },
  { left: '91%', duration: '21s', delay: '-3s', size: 12, color: '#FBCFE8' },
];

const FIREFLIES = [
  { left: '10%', top: '22%', duration: '7.5s', delay: '-1s', size: 4 },
  { left: '26%', top: '64%', duration: '9s', delay: '-3s', size: 5 },
  { left: '44%', top: '30%', duration: '8.2s', delay: '-5s', size: 4 },
  { left: '62%', top: '76%', duration: '10s', delay: '-2s', size: 5 },
  { left: '78%', top: '25%', duration: '7.8s', delay: '-4s', size: 4 },
  { left: '88%', top: '58%', duration: '8.8s', delay: '-6s', size: 5 },
  { left: '16%', top: '82%', duration: '9.4s', delay: '-2.5s', size: 4 },
  { left: '54%', top: '16%', duration: '8.4s', delay: '-1.5s', size: 3 },
];

/**
 * Painterly Studio Ghibli-inspired animated sky/meadow backdrop.
 * Uses compositor-only CSS transforms and opacity so main content stays ultra-responsive.
 */
export function GhibliBackdrop({ enabled, darkMode }: { enabled: boolean; darkMode: boolean }) {
  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Atmospheric porcelain-to-peach base gradient matching reference theme */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          darkMode
            ? 'bg-[radial-gradient(ellipse_at_top_left,rgba(34,102,122,0.22),transparent_48%),radial-gradient(ellipse_at_bottom_right,rgba(245,170,70,0.12),transparent_44%),linear-gradient(180deg,#0B1C22_0%,#0E252E_55%,#0B1C22_100%)]'
            : 'bg-[radial-gradient(ellipse_at_top_left,rgba(227,239,243,0.7),transparent_48%),radial-gradient(ellipse_at_top_right,rgba(255,240,223,0.78),transparent_46%),radial-gradient(ellipse_at_bottom_left,rgba(227,239,243,0.45),transparent_48%),linear-gradient(180deg,#F4F7F8_0%,#F8FAFB_55%,#F2F6F7_100%)]'
        }`}
      />

      {/* Soft drifting painterly clouds (Light Mode) */}
      {!darkMode && (
        <>
          <svg
            className="animate-ghibli-cloud-slow absolute top-10 left-0 w-72 opacity-55 text-white"
            viewBox="0 0 280 96"
            fill="currentColor"
          >
            <path d="M26 78h224c16 0 26-10 26-22 0-12-9-21-21-22-4-16-19-28-38-28-11 0-21 4-28 11-7-11-19-17-33-17-22 0-40 16-43 37-11-4-24 0-32 9-4-1-8-2-12-2-18 0-33 12-36 28-5 1-7 4-7 6z" />
          </svg>
          <svg
            className="animate-ghibli-cloud-mid absolute top-44 left-0 w-56 opacity-40 text-white"
            style={{ animationDelay: '-26s' }}
            viewBox="0 0 280 96"
            fill="currentColor"
          >
            <path d="M26 78h224c16 0 26-10 26-22 0-12-9-21-21-22-4-16-19-28-38-28-11 0-21 4-28 11-7-11-19-17-33-17-22 0-40 16-43 37-11-4-24 0-32 9-4-1-8-2-12-2-18 0-33 12-36 28-5 1-7 4-7 6z" />
          </svg>

          {/* Gentle drifting sunlit sakura petals / pollen */}
          {PETALS.map((p, i) => (
            <span
              key={i}
              className="animate-ghibli-petal absolute top-0 rounded-[70%_30%_70%_30%]"
              style={{
                left: p.left,
                width: `${p.size}px`,
                height: `${p.size * 0.72}px`,
                backgroundColor: p.color,
                animationDuration: p.duration,
                animationDelay: p.delay,
              }}
            />
          ))}
        </>
      )}

      {/* Tranquil twilight fireflies (Dark Mode) */}
      {darkMode &&
        FIREFLIES.map((f, i) => (
          <span
            key={i}
            className="animate-ghibli-firefly absolute rounded-full bg-amber-300"
            style={{
              left: f.left,
              top: f.top,
              width: `${f.size}px`,
              height: `${f.size}px`,
              boxShadow: '0 0 12px 3px rgba(252, 211, 77, 0.48)',
              animationDuration: f.duration,
              animationDelay: f.delay,
            }}
          />
        ))}
    </div>
  );
}
