interface PulseClubLogoProps {
  className?: string;
  alt?: string;
  /**
   * 'auto' switches automatically between black (light mode) and white (dark mode) wordmarks via CSS.
   * Use 'dark' for always-dark surfaces (e.g. petrol cards) and 'light' for always-light surfaces (e.g. receipts).
   */
  variant?: 'auto' | 'light' | 'dark';
}

export function PulseClubLogo({
  className = 'h-8 w-auto',
  alt = 'PulseClub',
  variant = 'auto',
}: PulseClubLogoProps) {
  const base = import.meta.env.BASE_URL;
  const lightSrc = `${base}assets/logo-pulseclub-light.png?v=6`;
  const darkSrc = `${base}assets/logo-pulseclub-dark.png?v=6`;

  if (variant === 'light') {
    return (
      <img
        src={lightSrc}
        alt={alt}
        className={`block max-w-full object-contain object-left select-none shrink-0 ${className}`}
        draggable={false}
      />
    );
  }

  if (variant === 'dark') {
    return (
      <img
        src={darkSrc}
        alt={alt}
        className={`block max-w-full object-contain object-left select-none shrink-0 ${className}`}
        draggable={false}
      />
    );
  }

  return (
    <>
      <img
        src={lightSrc}
        alt={alt}
        className={`block max-w-full object-contain object-left select-none shrink-0 dark:hidden ${className}`}
        draggable={false}
      />
      <img
        src={darkSrc}
        alt={alt}
        className={`hidden max-w-full object-contain object-left select-none shrink-0 dark:block ${className}`}
        draggable={false}
      />
    </>
  );
}
