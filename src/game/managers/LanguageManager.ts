

import type { Translations, Language } from '../data/locales/types';
import { en } from '../data/locales/en';
import { zh } from '../data/locales/zh';
import { ja } from '../data/locales/ja';

export type { Language, Translations };

const translations: Record<Language, Translations> = {
    en,
    zh,
    ja
};

interface LanguageState {
    currentLanguage: Language;
    t: Translations;
    setLanguage: (lang: Language) => void;
}

// Facade Hook: Wraps GameSaveStore for language logic
import { useGameSaveStore } from './GameSaveStore';

export const useLanguageStore = (): LanguageState => {
    const currentLanguage = useGameSaveStore(state => state.settings.language);
    const setSettings = useGameSaveStore(state => state.setSettings);

    // Derived state
    const t = translations[currentLanguage];

    const setLanguage = (lang: Language) => {
        setSettings({ language: lang });
    };

    return { currentLanguage, t, setLanguage };
};

export const languages: { code: Language; label: string }[] = [
    { code: 'en', label: 'ENGLISH' },
    { code: 'zh', label: '繁體中文' },
    { code: 'ja', label: '日本語' }
];
