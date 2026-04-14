import { useEffect, useRef } from 'react';
import flatpickr from 'flatpickr';
import 'flatpickr/dist/flatpickr.css';
import Label from './Label';
import { CalenderIcon } from '../../icons';
import Hook = flatpickr.Options.Hook;
import DateOption = flatpickr.Options.DateOption;
import * as React from 'react';
import { Italian } from 'flatpickr/dist/l10n/it';
import Instance = flatpickr.Instance;

type PropsType = {
  id: string;
  mode?: 'single' | 'multiple' | 'range' | 'time';
  onChange?: Hook | Hook[];
  defaultDate?: DateOption;
  label?: string;
  placeholder?: string;
  success?: boolean;
  error?: boolean;
  hint?: string;
  minDate?: DateOption;
  maxDate?: DateOption;
};

// Helper to handle date parsing/formatting consistently
const parseDate = (d: DateOption | undefined): Date | undefined => {
  if (!d) return undefined;
  if (d instanceof Date) {
    return isNaN(d.getTime()) ? undefined : d;
  }
  if (typeof d === 'string') {
    const date = new Date(d);
    return isNaN(date.getTime()) ? undefined : date;
  }
  return undefined;
};

export default function DatePicker({
  id,
  mode,
  onChange,
  label,
  defaultDate,
  placeholder,
  success = false,
  error = false,
  hint,
  minDate,
  maxDate,
  disabled = false,
}: PropsType & { disabled?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const fpInstance = useRef<Instance | null>(null);

  // Initial build
  useEffect(() => {
    if (!inputRef.current) return;

    fpInstance.current = flatpickr(inputRef.current, {
      mode: mode || 'single',
      static: false,
      appendTo: window.document.body,
      monthSelectorType: 'static',
      locale: Italian,
      allowInput: true,
      clickOpens: !disabled, // Prevent opening if disabled
      dateFormat: 'd/m/Y', // User friendly format
      defaultDate: parseDate(defaultDate),
      minDate: parseDate(minDate),
      maxDate: parseDate(maxDate),
      onChange: (selectedDates, _, instance) => {
        if (onChange) {
          // Internal value is always Y-m-d for the API/Parents
          const internalValue = selectedDates[0] ? instance.formatDate(selectedDates[0], 'Y-m-d') : '';
          if (typeof onChange === 'function') {
            (onChange as (selectedDates: Date[], dateStr: string, instance: Instance) => void)(
              selectedDates,
              internalValue,
              instance,
            );
          }
        }
      },
    });

    return () => {
      if (fpInstance.current) {
        fpInstance.current.destroy();
        fpInstance.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]); // Re-init flatpickr when disabled status changes to update clickOpens

  // Incremental updates without rebuilding the whole input
  useEffect(() => {
    if (fpInstance.current) {
      fpInstance.current.set('minDate', parseDate(minDate));
    }
  }, [minDate]);

  useEffect(() => {
    if (fpInstance.current) {
      fpInstance.current.set('maxDate', parseDate(maxDate));
    }
  }, [maxDate]);

  useEffect(() => {
    if (fpInstance.current) {
      const parsed = parseDate(defaultDate);
      if (parsed) {
        fpInstance.current.setDate(parsed, false);
      } else {
        fpInstance.current.clear();
      }
    }
  }, [defaultDate]);

  return (
    <div>
      {label && <Label htmlFor={id}>{label}</Label>}

      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          placeholder={placeholder}
          disabled={disabled}
          className={`shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/20 dark:focus:border-brand-800 h-11 w-full appearance-none rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:ring-3 focus:outline-hidden disabled:cursor-not-allowed disabled:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:disabled:bg-gray-800 ${
            error
              ? 'border-error-500! !focus:border-error-300 !focus:ring-error-500/20 !dark:text-error-400 !dark:border-error-500 !dark:focus:border-error-800'
              : ''
          } `}
        />

        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-gray-500 dark:text-gray-400">
          <CalenderIcon className="size-6" />
        </span>
      </div>
      {hint && (
        <p
          className={`mt-1.5 text-xs ${
            error ? 'text-error-500' : success ? 'text-success-500' : 'text-gray-500'
          }`}
        >
          {hint}
        </p>
      )}
    </div>
  );
}
