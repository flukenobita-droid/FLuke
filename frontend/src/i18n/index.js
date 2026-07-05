import en from './en.json';
import th from './th.json';
import zh from './zh.json';

const translations = { en, th, zh };

export const languages = [
  { code: 'en', label: 'English', flag: '🇺🇸' },
  { code: 'th', label: 'ภาษาไทย', flag: '🇹🇭' },
  { code: 'zh', label: '中文', flag: '🇨🇳' },
];

export default translations;
