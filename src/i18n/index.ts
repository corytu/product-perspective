import en from './en.json';
import zhTW from './zh-TW.json';

export type Locale = 'zh-TW' | 'en';
export type Strings = typeof zhTW;

// 兩份字典的結構必須相同（由 npm run check:knowledge 檢查），改文案時要一起改
const dictionaries: Record<Locale, Strings> = { 'zh-TW': zhTW, en };

export const defaultLocale: Locale = 'zh-TW';

export function getStrings(locale: string | undefined): Strings {
  return dictionaries[locale as Locale] ?? dictionaries[defaultLocale];
}

/** 網址路徑。build.format 為 'file' 時，建置中的路徑是 /en.html，實際網址是 /en（index 則是根目錄 /） */
export const cleanPath = (pathname: string) => pathname.replace(/(?:index)?\.html$/, '');

/** 同一頁在各語言的路徑：zh-TW 沒有前綴，en 放在 /en 之下 */
export function localizedPaths(pathname: string): Record<Locale, string> {
  const base = cleanPath(pathname).replace(/^\/en(?=\/|$)/, '') || '/';
  return { 'zh-TW': base, en: base === '/' ? '/en' : `/en${base}` };
}
