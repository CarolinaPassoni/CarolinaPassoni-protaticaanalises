import React from 'react';
import { useLanguage, Language } from '../context/LanguageContext';
import { Globe } from 'lucide-react';

const LanguageSelector: React.FC = () => {
    const { language, setLanguage, t } = useLanguage();

    const options: { code: Language; label: string; flag: string }[] = [
        { code: 'pt', label: 'Português (Brasil)', flag: '🇧🇷' },
        { code: 'en', label: 'English', flag: '🇬🇧' },
        { code: 'es', label: 'Español', flag: '🇪🇸' },
    ];

    return (
        <div className="language-selector print:hidden">
            <div className="language-label">
                <Globe className="h-4 w-4" />
                <span className="text-xs uppercase font-semibold tracking-wider">
                    {language === 'pt' ? 'Idioma do Sistema' : language === 'en' ? 'System Language' : 'Idioma del Sistema'}
                </span>
            </div>
            
            <div className="language-options">
                {options.map((opt) => {
                    const isSelected = language === opt.code;
                    return (
                        <button
                            key={opt.code}
                            onClick={() => setLanguage(opt.code)}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-all duration-300 focus:outline-none ${
                                isSelected
                                    ? 'language-selected'
                                    : 'language-unselected'
                            }`}
                        >
                            <span className="text-sm">{opt.flag}</span>
                            <span>{opt.label.split(' ')[0]}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default LanguageSelector;
