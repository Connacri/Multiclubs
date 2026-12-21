import { ArrowRight } from 'lucide-react';
import bannerIllustration from '../../assets/images/cocreation_banner_1797849921073.jpg';
import { useI18n } from '../../i18n/I18nContext';
import { CO_CREATION_CONTENT } from '../../i18n/coCreationDictionary';

export function CoCreationBanner({
  onOpen,
  className = '',
}: {
  onOpen: () => void;
  className?: string;
}) {
  const { locale, isRtl } = useI18n();
  const copy = CO_CREATION_CONTENT[locale].banner;

  return (
    <button
      type="button"
      onClick={onOpen}
      data-no-translate="true"
      aria-label={copy.ariaLabel}
      className={`group relative w-full overflow-hidden rounded-2xl border border-petrol-900/15 bg-petrol-950 text-start transition-transform duration-200 hover:scale-[1.004] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-apricot-500 cursor-pointer ${className}`}
    >
      <img
        src={bannerIllustration}
        alt=""
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03] ${
          isRtl ? '-scale-x-100' : ''
        }`}
      />
      {/* Directional contrast veil preserving text legibility while showcasing the right-side illustration */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 ${
          isRtl
            ? 'bg-gradient-to-l from-petrol-950/95 via-petrol-900/82 to-petrol-900/15'
            : 'bg-gradient-to-r from-petrol-950/95 via-petrol-900/82 to-petrol-900/15'
        }`}
      />

      <div className="relative z-10 flex flex-col gap-3 px-4 py-4 sm:px-6 sm:py-5 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-apricot-300">
            {copy.kicker}
          </p>
          <p className="font-display text-base sm:text-lg font-extrabold leading-snug text-white drop-shadow-sm">
            {copy.title}
          </p>
          <p className="hidden sm:block text-xs sm:text-[13px] leading-relaxed text-white/85">
            {copy.subtitle}
          </p>
        </div>

        <span className="self-start md:self-center inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full bg-apricot-500 px-5 py-2 text-xs sm:text-sm font-extrabold text-petrol-950 shadow-sm transition-colors group-hover:bg-apricot-400">
          <span className="whitespace-nowrap">{copy.cta}</span>
          <ArrowRight
            className={`h-4 w-4 transition-transform group-hover:translate-x-0.5 ${
              isRtl ? 'rotate-180 group-hover:-translate-x-0.5' : ''
            }`}
          />
        </span>
      </div>
    </button>
  );
}
