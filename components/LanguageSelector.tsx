import React from 'react';
import { Language } from '../types';

interface LanguageSelectorProps {
  languages: Language[];
  selectedLanguages: string[];
  onChange: (langs: string[]) => void;
}

const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  languages,
  selectedLanguages,
  onChange,
}) => {
  const toggleLanguage = (code: string) => {
    if (selectedLanguages.includes(code)) {
      onChange(selectedLanguages.filter((l) => l !== code));
    } else {
      onChange([...selectedLanguages, code]);
    }
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
      {languages.map((lang) => {
        const isSelected = selectedLanguages.includes(lang.code);
        return (
          <button
            key={lang.code}
            onClick={() => toggleLanguage(lang.code)}
            className={`
              relative px-4 py-3 rounded-lg font-medium text-sm transition-all duration-200 flex items-center justify-between group
              ${
                isSelected
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/25 border border-purple-500'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600 border border-transparent'
              }
            `}
          >
            <span>{lang.name}</span>
            {isSelected && (
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            )}
          </button>
        );
      })}
    </div>
  );
};

export default LanguageSelector;