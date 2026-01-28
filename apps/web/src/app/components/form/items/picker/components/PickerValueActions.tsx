import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlusIcon } from '@fe/app/icons';

interface PickerValueActionsProps {
    onAddValue: (type: 'picker_simple' | 'picker_advanced' | 'note') => void;
}

export function PickerValueActions({ onAddValue }: PickerValueActionsProps) {
    const { t } = useTranslation();

    return (
        <div className="flex flex-wrap items-center justify-center gap-3 py-4">
            <button
                type="button"
                onClick={() => onAddValue('picker_advanced')}
                className="hover:border-brand-300 hover:text-brand-600 dark:hover:border-brand-500 dark:hover:text-brand-400 flex items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50/50 px-5 py-3 text-xs font-bold tracking-wider text-gray-600 uppercase shadow-sm transition-all hover:bg-white active:scale-95 dark:border-gray-700 dark:bg-white/5 dark:text-gray-400"
            >
                <PlusIcon className="h-5 w-5 shrink-0" />
                {t('forms:items.picker.addPickerAdvanced')}
            </button>
            <button
                type="button"
                onClick={() => onAddValue('picker_simple')}
                className="hover:border-brand-300 hover:text-brand-600 dark:hover:border-brand-500 dark:hover:text-brand-400 flex items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50/50 px-5 py-3 text-xs font-bold tracking-wider text-gray-600 uppercase shadow-sm transition-all hover:bg-white active:scale-95 dark:border-gray-700 dark:bg-white/5 dark:text-gray-400"
            >
                <PlusIcon className="h-5 w-5 shrink-0" />
                {t('forms:items.picker.addPickerSimple')}
            </button>
            <button
                type="button"
                onClick={() => onAddValue('note')}
                className="hover:border-brand-300 hover:text-brand-600 dark:hover:border-brand-500 dark:hover:text-brand-400 flex items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50/50 px-5 py-3 text-xs font-bold tracking-wider text-gray-600 uppercase shadow-sm transition-all hover:bg-white active:scale-95 dark:border-gray-700 dark:bg-white/5 dark:text-gray-400"
            >
                <PlusIcon className="h-5 w-5 shrink-0" />
                {t('forms:items.picker.addNote')}
            </button>
        </div>
    );
}
