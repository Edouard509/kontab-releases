import React from 'react';
import type { CompanySettings, CompanyMeta } from '../../../shared/types';
import { Lang } from '../i18n/translations';
interface AppContextValue {
    companies: CompanyMeta[];
    activeCompany: CompanyMeta | null;
    settings: CompanySettings | null;
    loading: boolean;
    refreshCompanies: () => Promise<void>;
    refreshSettings: () => Promise<void>;
    selectCompany: (id: string) => Promise<void>;
    clearActiveCompany: () => void;
    lang: Lang;
    setLang: (l: Lang) => void;
    t: (key: string) => string;
    currencySymbol: (code: string) => string;
}
export declare function AppProvider({ children }: {
    children: React.ReactNode;
}): React.JSX.Element;
export declare function useApp(): AppContextValue;
export {};
