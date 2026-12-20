import zhTW from './zh-TW.json';

// 之後加英文首頁時：新增 en.json，並在這裡註冊即可。
const dictionaries = {
  'zh-TW': zhTW,
} as const;

export type Locale = keyof typeof dictionaries;
export type Strings = (typeof dictionaries)[Locale];

export const defaultLocale: Locale = 'zh-TW';

export function getStrings(locale: string | undefined): Strings {
  return dictionaries[locale as Locale] ?? dictionaries[defaultLocale];
}
