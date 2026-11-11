// English , Chinese and Malay , same three languages as the mobile app.
// The choice is remembered in this browser.

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en';
import zh from './locales/zh';
import ms from './locales/ms';

const STORAGE_KEY = 'spc-admin-lang';

export const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'zh', label: '中文' },
  { value: 'ms', label: 'Melayu' },
];

function savedLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (LANGUAGES.some((l) => l.value === saved)) return saved;
  } catch {
    // storage blocked
  }
  const browser = (navigator.language || 'en').slice(0, 2);
  return LANGUAGES.some((l) => l.value === browser) ? browser : 'en';
}

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, zh: { translation: zh }, ms: { translation: ms } },
  lng: savedLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

i18n.on('languageChanged', (lng) => {
  try {
    localStorage.setItem(STORAGE_KEY, lng);
  } catch {
    // storage blocked
  }
});

export default i18n;
