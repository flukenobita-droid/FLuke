import React, { createContext, useContext, useState, useEffect } from 'react';
import translations, { languages } from '../i18n';

const LanguageContext = createContext(null);

export const useLanguage = () => useContext(LanguageContext);

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(localStorage.getItem('lang') || 'en');

  useEffect(() => {
    localStorage.setItem('lang', lang);
  }, [lang]);

  const t = (key) => {
    const keys = key.split('.');
    let value = translations[lang];
    for (const k of keys) {
      value = value?.[k];
    }
    return value || key;
  };

  const currentLang = languages.find(l => l.code === lang);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, currentLang, languages }}>
      {children}
    </LanguageContext.Provider>
  );
};
