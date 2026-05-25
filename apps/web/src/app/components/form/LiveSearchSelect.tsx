import React, { useState, useEffect, useRef } from 'react';
import classNames from 'classnames';

interface Option {
  value: string;
  label: string;
}

interface LiveSearchSelectProps {
  options: Option[];
  placeholder?: string;
  onChange: (value: string) => void;
  className?: string;
  defaultValue?: string;
  disabled?: boolean;
}

const LiveSearchSelect: React.FC<LiveSearchSelectProps> = ({
  options,
  placeholder = 'Select',
  onChange,
  className = '',
  defaultValue = '',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const [selectedValue, setSelectedValue] = useState(defaultValue);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedValue(defaultValue);
  }, [defaultValue]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        if (selectedValue) {
          const selectedOption = options.find((opt) => opt.value === selectedValue);
          if (selectedOption) {
            setSearchValue(selectedOption.label);
          } else {
            setSearchValue('');
          }
        } else {
          setSearchValue('');
        }
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, selectedValue, options]);

  useEffect(() => {
    if (!isOpen) {
      if (selectedValue) {
        const selectedOption = options.find((opt) => opt.value === selectedValue);
        if (selectedOption) {
          setSearchValue(selectedOption.label);
        } else {
          setSearchValue('');
        }
      } else {
        setSearchValue('');
      }
    }
  }, [selectedValue, options, isOpen]);

  const filteredOptions = options.filter((option) =>
    option.label.toLowerCase().includes(searchValue.toLowerCase())
  );

  const handleSelect = (value: string, label: string) => {
    setSelectedValue(value);
    setSearchValue(label);
    setIsOpen(false);
    onChange(value);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e.target.value);
    if (!isOpen) setIsOpen(true);
    
    // Se l'utente cancella tutto, resettiamo il valore selezionato per emettere un evento vuoto
    if (e.target.value === '') {
      setSelectedValue('');
      onChange('');
    }
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      <div className="relative w-full">
        <input
          type="text"
          value={searchValue}
          onChange={handleInputChange}
          onClick={() => !disabled && setIsOpen(true)}
          disabled={disabled}
          placeholder={placeholder}
          className={classNames(
            'shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 pr-11 text-sm placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30',
            disabled
              ? 'cursor-not-allowed bg-gray-100 text-gray-500 opacity-40 dark:bg-gray-800'
              : 'text-gray-800 dark:text-white/90',
            className
          )}
        />
        <div 
          className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3"
          onClick={() => !disabled && setIsOpen(!isOpen)}
        >
          <svg
            className={classNames('h-5 w-5 text-gray-400 transition-transform', isOpen ? 'rotate-180' : '')}
            fill="none"
            viewBox="0 0 20 20"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M5 8l5 5 5-5" />
          </svg>
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-hidden sm:text-sm dark:bg-gray-900 dark:ring-gray-700">
          {filteredOptions.length === 0 ? (
            <div className="relative cursor-default select-none py-2 px-4 text-gray-700 dark:text-gray-400">
              Nessun risultato trovato.
            </div>
          ) : (
            filteredOptions.map((option) => (
              <div
                key={option.value}
                className={classNames(
                  'relative cursor-pointer select-none py-2 pl-3 pr-9 hover:bg-gray-100 dark:hover:bg-gray-800',
                  option.value === selectedValue ? 'bg-gray-50 font-semibold dark:bg-gray-800' : 'font-normal text-gray-900 dark:text-gray-300'
                )}
                onClick={() => handleSelect(option.value, option.label)}
              >
                <span className="block truncate">{option.label}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default LiveSearchSelect;
