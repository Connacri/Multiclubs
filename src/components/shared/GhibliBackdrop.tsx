import React from 'react';

const PETALS = [
  { left: '6%', duration: '18s', delay: '-2s', size: 11, color: '#E6D5B7' },
  { left: '19%', duration: '23s', delay: '-9s', size: 9, color: '#F8A07E' },
  { left: '34%', duration: '20s', delay: '-4s', size: 12, color: '#EFE5D3' },
  { left: '49%', duration: '25s', delay: '-14s', size: 10, color: '#E6D5B7' },
  { left: '64%', duration: '19s', delay: '-7s', size: 11, color: '#D8CCBB' },
  { left: '78%', duration: '22s', delay: '-11s', size: 10, color: '#F8A07E' },
  { left: '91%', duration: '21s', delay: '-3s', size: 12, color: '#E6D5B7' },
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
      {/* Atmospheric Gargoyle Gas / Space Cadet gradient */}
      <div
        className={`absolute inset-0 transition-opacity duration-500 ${
          darkMode
            ? 'bg-[radial-gradient(ellipse_at_top_left,rgba(19,152,163,0.24),transparent_50%),radial-gradient(ellipse_at_bottom_right,rgba(248,131,36,0.14),transparent_46%),linear-gradient(180deg,#062328_0%,#073E46_58%,#062328_100%)]'
            : 'bg-[radial-gradient(ellipse_at_top_left,rgba(230,213,183,0.52),transparent_50%),radial-gradient(ellipse_at_top_right,rgba(248,131,36,0.08),transparent_44%),radial-gradient(ellipse_at_bottom_left,rgba(230,213,183,0.34),transparent_48%),linear-gradient(180deg,#F7F3EB_0%,#FAF7F1_55%,#F4EEE1_100%)]'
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
            className={`animate-ghibli-firefly absolute rounded-full ${i % 2 === 0 ? 'bg-[#F88324]' : 'bg-[#E6D5B7]'}`}
            style={{
              left: f.left,
              top: f.top,
              width: `${f.size}px`,
              height: `${f.size}px`,
              boxShadow:
                i % 2 === 0
                  ? '0 0 12px 3px rgba(248, 131, 36, 0.48)'
                  : '0 0 12px 3px rgba(230, 213, 183, 0.42)',
              animationDuration: f.duration,
              animationDelay: f.delay,
            }}
          />
        ))}
    </div>
  );
}
