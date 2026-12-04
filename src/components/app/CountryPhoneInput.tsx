import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Globe, Search } from 'lucide-react';
import type { StudioLanguage } from '../../types/tawseela.ts';
import {
  WORLD_COUNTRIES,
  filterCountries,
  findCountryByCode,
  formatE164Phone,
  splitE164Phone,
  type CountryDialOption,
} from '../../utils/countries.ts';
import { getMessages } from '../../i18n/index.ts';

interface CountryPhoneInputProps {
  id: string;
  lang: StudioLanguage;
  value: string;
  defaultCountryCode?: string;
  placeholder?: string;
  onChange: (e164Value: string, country: CountryDialOption) => void;
  testId?: string;
}

export const CountryPhoneInput: React.FC<CountryPhoneInputProps> = ({
  id,
  lang,
  value,
  defaultCountryCode = 'US',
  placeholder,
  onChange,
  testId,
}) => {
  const isAr = lang === 'ar';
  const msgs = getMessages(lang);
  const initialSplit = useMemo(
    () => splitE164Phone(value, defaultCountryCode),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [selectedCountry, setSelectedCountry] = useState<CountryDialOption>(
    () => findCountryByCode(defaultCountryCode) ?? initialSplit.country ?? WORLD_COUNTRIES[0]
  );
  const [nationalInput, setNationalInput] = useState<string>(initialSplit.nationalNumber);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync external E.164 updates cleanly
  useEffect(() => {
    if (!value) {
      setNationalInput('');
      return;
    }
    const split = splitE164Phone(value, selectedCountry.code);
    if (value.startsWith('+')) {
      setSelectedCountry(split.country);
      setNationalInput(split.nationalNumber);
    }
  }, [value]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filteredCountries = useMemo(
    () => filterCountries(searchQuery),
    [searchQuery]
  );

  const handleSelectCountry = (country: CountryDialOption) => {
    setSelectedCountry(country);
    setDropdownOpen(false);
    setSearchQuery('');
    const formatted = nationalInput.trim()
      ? formatE164Phone(country.dialCode, nationalInput)
      : '';
    onChange(formatted, country);
  };

  const handleNumberChange = (raw: string) => {
    setNationalInput(raw);
    const trimmed = raw.trim();
    if (!trimmed) {
      onChange('', selectedCountry);
      return;
    }
    if (trimmed.startsWith('+')) {
      const split = splitE164Phone(trimmed, selectedCountry.code);
      setSelectedCountry(split.country);
      onChange(formatE164Phone(split.country.dialCode, trimmed), split.country);
      return;
    }
    onChange(formatE164Phone(selectedCountry.dialCode, trimmed), selectedCountry);
  };

  return (
    <div ref={containerRef} className="relative" data-testid={testId}>
      <div
        dir="ltr"
        className="flex items-stretch rounded-xl bg-[#F6F9F8] border border-[#D4E1DF] focus-within:border-[#0E6B6D] focus-within:bg-white transition-colors overflow-hidden"
      >
        <button
          type="button"
          data-testid={testId ? `${testId}-country-btn` : 'country-picker-btn'}
          aria-expanded={dropdownOpen}
          aria-label={isAr ? 'اختر رمز الدولة' : 'Select country dial code'}
          onClick={() => setDropdownOpen((prev) => !prev)}
          className="min-h-[46px] px-3 bg-[#EDF4F3] hover:bg-[#E2EEEC] border-r border-[#D4E1DF] flex items-center gap-1.5 text-xs font-bold text-[#072E33] shrink-0 transition-colors"
        >
          <span className="text-base leading-none" aria-hidden="true">
            {selectedCountry.flag}
          </span>
          <span className="font-mono-tabular">{selectedCountry.dialCode}</span>
          <ChevronDown className="w-3.5 h-3.5 text-[#537377]" />
        </button>

        <input
          id={id}
          type="tel"
          dir="ltr"
          data-testid={testId ? `${testId}-number-input` : 'country-phone-number-input'}
          maxLength={24}
          autoComplete="tel-national"
          value={nationalInput}
          onChange={(e) => handleNumberChange(e.target.value)}
          placeholder={placeholder ?? '501 234 567'}
          className="w-full min-h-[46px] px-3.5 bg-transparent text-sm text-[#072E33] placeholder:text-[#7D9A9E] focus:outline-none font-mono-tabular text-left"
        />
      </div>

      {dropdownOpen && (
        <div
          data-testid={testId ? `${testId}-dropdown` : 'country-picker-dropdown'}
          className="absolute z-50 mt-1.5 inset-x-0 rounded-2xl bg-white border border-[#C7D8D6] shadow-2xl overflow-hidden"
        >
          <div className="p-2.5 border-b border-[#E4ECEA] bg-[#F8FAF9]">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-[#648185] absolute start-3 pointer-events-none" />
              <input
                type="search"
                data-testid={testId ? `${testId}-search` : 'country-picker-search'}
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={msgs.auth.searchCountryPlaceholder}
                className="w-full min-h-[36px] ps-8 pe-3 rounded-xl bg-white border border-[#D4E1DF] text-xs text-[#072E33] focus:outline-none focus:border-[#0E6B6D]"
              />
            </div>
          </div>

          <ul
            role="listbox"
            className="max-h-56 overflow-y-auto divide-y divide-[#F0F4F3]"
          >
            {filteredCountries.length === 0 ? (
              <li className="px-4 py-4 text-center text-xs text-[#537377] flex items-center justify-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                <span>{isAr ? 'لا توجد دول مطابقة' : 'No matching countries'}</span>
              </li>
            ) : (
              filteredCountries.map((country) => (
                <li key={country.code} role="option" aria-selected={selectedCountry.code === country.code}>
                  <button
                    type="button"
                    data-testid={`country-option-${country.code}`}
                    onClick={() => handleSelectCountry(country)}
                    className={`w-full px-3.5 py-2.5 text-xs flex items-center justify-between gap-2 transition-colors ${
                      selectedCountry.code === country.code
                        ? 'bg-[#EEF6F5] text-[#072E33] font-bold'
                        : 'hover:bg-[#F6F9F8] text-[#072E33]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="text-base leading-none">{country.flag}</span>
                      <span className="truncate">
                        {isAr ? country.nameAr : country.nameEn}
                      </span>
                      <span className="text-[10px] text-[#6B868A] font-mono-tabular">
                        ({country.code})
                      </span>
                    </span>
                    <span dir="ltr" className="font-mono-tabular font-semibold text-[#0E6B6D] shrink-0">
                      {country.dialCode}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
