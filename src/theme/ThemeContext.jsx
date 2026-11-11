// Light / dark mode (Ant Design algorithm) , remembered in this browser.

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ConfigProvider, theme as antTheme, App as AntApp } from 'antd';
import enUS from 'antd/locale/en_US';
import zhCN from 'antd/locale/zh_CN';
import msMY from 'antd/locale/ms_MY';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import 'dayjs/locale/ms-my';
import { useTranslation } from 'react-i18next';

const ThemeContext = createContext(null);
// v2: the old key could hold a value saved automatically from the OS setting
const STORAGE_KEY = 'spc-admin-theme-v2';

const ANT_LOCALES = { en: enUS, zh: zhCN, ms: msMY };
const DAYJS_LOCALES = { en: 'en', zh: 'zh-cn', ms: 'ms-my' };

function savedMode() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // storage blocked
  }
  return 'light'; // default until the admin picks dark in the top bar
}

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(savedMode);
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage || 'en';

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
  }, [mode]);

  useEffect(() => {
    dayjs.locale(DAYJS_LOCALES[lang] || 'en');
    document.documentElement.lang = lang;
  }, [lang]);

  // only an explicit toggle is remembered, so a fresh browser always starts light
  const value = useMemo(
    () => ({
      mode,
      toggle: () => {
        const next = mode === 'dark' ? 'light' : 'dark';
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch {
          // storage blocked
        }
        setMode(next);
      },
    }),
    [mode],
  );

  return (
    <ThemeContext.Provider value={value}>
      <ConfigProvider
        locale={ANT_LOCALES[lang] || enUS}
        theme={{
          algorithm: mode === 'dark' ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm,
          token: { colorPrimary: '#1677ff', borderRadius: 8 },
        }}
      >
        <AntApp>{children}</AntApp>
      </ConfigProvider>
    </ThemeContext.Provider>
  );
}

export function useThemeMode() {
  return useContext(ThemeContext);
}
