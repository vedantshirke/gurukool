/**
 * i18next setup. English is the default (Gurukool serves tutors across India); Marathi and Hindi are full
 * translations, chosen on G01 and changeable on G31. Every user-facing string goes through t('key').
 */
import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './locales/en.json';
import hi from './locales/hi.json';
import mr from './locales/mr.json';

export const SUPPORTED = ['en', 'mr', 'hi'] as const;
export type AppLocale = (typeof SUPPORTED)[number];

const device = getLocales()[0]?.languageCode;
const initial: AppLocale = (SUPPORTED as readonly string[]).includes(device ?? '') ? (device as AppLocale) : 'en';

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, mr: { translation: mr }, hi: { translation: hi } },
  lng: initial,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
