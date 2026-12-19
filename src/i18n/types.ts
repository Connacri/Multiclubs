export type Locale = 'fr' | 'ar' | 'en' | 'es' | 'zh';

export interface LocaleMeta {
  code: Locale;
  flag: string;
  shortLabel: string;
  nativeLabel: string;
  dir: 'ltr' | 'rtl';
  dateLocale: string;
}

export const LOCALES: LocaleMeta[] = [
  { code: 'fr', flag: '🇫🇷', shortLabel: 'FR', nativeLabel: 'Français', dir: 'ltr', dateLocale: 'fr-FR' },
  { code: 'ar', flag: '🇩🇿', shortLabel: 'AR', nativeLabel: 'العربية', dir: 'rtl', dateLocale: 'ar-DZ' },
  { code: 'en', flag: '🇬🇧', shortLabel: 'EN', nativeLabel: 'English', dir: 'ltr', dateLocale: 'en-US' },
  { code: 'es', flag: '🇪🇸', shortLabel: 'ES', nativeLabel: 'Español', dir: 'ltr', dateLocale: 'es-ES' },
  { code: 'zh', flag: '🇨🇳', shortLabel: 'ZH', nativeLabel: '中文', dir: 'ltr', dateLocale: 'zh-CN' },
];

export const LOCALE_MAP: Record<Locale, LocaleMeta> = {
  fr: LOCALES[0],
  ar: LOCALES[1],
  en: LOCALES[2],
  es: LOCALES[3],
  zh: LOCALES[4],
};

export type TranslationTriplet = {
  ar: string;
  en: string;
  es: string;
  zh?: string;
};
