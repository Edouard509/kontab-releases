import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { t as translate } from '../i18n/translations';
const AppContext = createContext(undefined);
export function AppProvider({ children }) {
    const [companies, setCompanies] = useState([]);
    const [activeCompanyId, setActiveCompanyId] = useState(null);
    const [settings, setSettings] = useState(null);
    const [loading, setLoading] = useState(true);
    const [lang, setLangState] = useState('ht');
    const refreshCompanies = useCallback(async () => {
        const list = (await window.api.companies.list());
        setCompanies(list);
    }, []);
    const refreshSettings = useCallback(async () => {
        if (!activeCompanyId) {
            setSettings(null);
            return;
        }
        const s = (await window.api.settings.get(activeCompanyId));
        setSettings(s);
        if (s.language)
            setLangState(s.language);
    }, [activeCompanyId]);
    const selectCompany = useCallback(async (id) => {
        await window.api.companies.setActive(id);
        setActiveCompanyId(id);
    }, []);
    const clearActiveCompany = useCallback(() => {
        setActiveCompanyId(null);
    }, []);
    useEffect(() => {
        ;
        (async () => {
            setLoading(true);
            const list = (await window.api.companies.list());
            setCompanies(list);
            const lastId = (await window.api.companies.lastOpened());
            if (lastId && list.find((c) => c.id === lastId)) {
                setActiveCompanyId(lastId);
            }
            setLoading(false);
        })();
    }, []);
    useEffect(() => {
        refreshSettings();
    }, [activeCompanyId, refreshSettings]);
    const activeCompany = useMemo(() => companies.find((c) => c.id === activeCompanyId) ?? null, [companies, activeCompanyId]);
    const setLang = useCallback((l) => {
        setLangState(l);
        if (activeCompanyId) {
            window.api.settings.update(activeCompanyId, { language: l });
        }
    }, [activeCompanyId]);
    const t = useCallback((key) => translate(lang, key), [lang]);
    const currencySymbol = useCallback((code) => {
        switch (code) {
            case 'USD':
                return '$';
            case 'HTG':
                return 'G';
            case 'DOP':
                return 'RD$';
            case 'CAD':
                return 'CA$';
            case 'MXN':
                return 'MX$';
            case 'BRL':
                return 'R$';
            default:
                return code;
        }
    }, []);
    const value = {
        companies,
        activeCompany,
        settings,
        loading,
        refreshCompanies,
        refreshSettings,
        selectCompany,
        clearActiveCompany,
        lang,
        setLang,
        t,
        currencySymbol
    };
    return _jsx(AppContext.Provider, { value: value, children: children });
}
export function useApp() {
    const ctx = useContext(AppContext);
    if (!ctx)
        throw new Error('useApp must be used within AppProvider');
    return ctx;
}
