import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlusIcon } from '@fe/app/icons';
import { ChildItemType } from '../ItemFatherForm.types';

interface FatherItemActionsProps {
    onAddChild: (type: ChildItemType) => void;
}

export function FatherItemActions({ onAddChild }: FatherItemActionsProps) {
    const { t } = useTranslation();

    const buttonClasses = "hover:border-brand-300 hover:text-brand-600 dark:hover:border-brand-500 dark:hover:text-brand-400 flex items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50/50 px-5 py-3 text-xs font-bold tracking-wider text-gray-600 uppercase shadow-sm transition-all hover:bg-white active:scale-95 dark:border-gray-700 dark:bg-white/5 dark:text-gray-400";

    return (
        <div className="flex flex-wrap items-center justify-center gap-3 py-4">
            <button
                type="button"
                onClick={() => onAddChild('list')}
                className={buttonClasses}
            >
                <PlusIcon className="h-5 w-5 shrink-0" />
                {t('forms:items.father.addList')}
            </button>
            <button
                type="button"
                onClick={() => onAddChild('text')}
                className={buttonClasses}
            >
                <PlusIcon className="h-5 w-5 shrink-0" />
                {t('forms:items.father.addText')}
            </button>
            <button
                type="button"
                onClick={() => onAddChild('input')}
                className={buttonClasses}
            >
                <PlusIcon className="h-5 w-5 shrink-0" />
                {t('forms:items.father.addInput')}
            </button>
            <button
                type="button"
                onClick={() => onAddChild('picker')}
                className={buttonClasses}
            >
                <PlusIcon className="h-5 w-5 shrink-0" />
                {t('forms:items.father.addPicker')}
            </button>
        </div>
    );
}
