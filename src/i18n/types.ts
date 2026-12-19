export type Locale = 'fr' | 'ar' | 'en' | 'es';

export interface LocaleMeta {
  code: Locale;
  shortLabel: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
  dateLocale: string;
}

export const LOCALES: LocaleMeta[] = [
  { code: 'fr', shortLabel: 'FR', nativeLabel: 'Français', dir: 'ltr', dateLocale: 'fr-FR' },
  { code: 'ar', shortLabel: 'AR', nativeLabel: 'العربية', dir: 'rtl', dateLocale: 'ar-DZ' },
  { code: 'en', shortLabel: 'EN', nativeLabel: 'English', dir: 'ltr', dateLocale: 'en-US' },
  { code: 'es', shortLabel: 'ES', nativeLabel: 'Español', dir: 'ltr', dateLocale: 'es-ES' },
];

export const LOCALE_MAP: Record<Locale, LocaleMeta> = {
  fr: LOCALES[0],
  ar: LOCALES[1],
  en: LOCALES[2],
  es: LOCALES[3],
};

export type TranslationTriplet = {
  ar: string;
  en: string;
  es: string;
};
