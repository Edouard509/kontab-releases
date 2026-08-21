export type Lang = 'fr' | 'en' | 'ht';
export declare const translations: Record<Lang, Record<string, string>>;
export declare function t(lang: Lang, key: string): string;
