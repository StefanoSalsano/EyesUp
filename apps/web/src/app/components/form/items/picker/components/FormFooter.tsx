import React from 'react';
import { useTranslation } from 'react-i18next';
import Button from '@fe/app/components/ui/button/Button';
import { FormMode } from '@eyesup/contracts';

interface FormFooterProps {
    mode: FormMode;
    onReset: () => void;
}

export function FormFooter({ mode, onReset }: FormFooterProps) {
    const { t } = useTranslation();

    return (
        <div className="mt-10 flex items-center justify-end gap-3 border-t border-gray-100 dark:border-gray-800">
            <div className="flex gap-3 p-5 lg:p-6">
                <Button variant="outline" type="button" size="sm" onClick={onReset}>
                    {t('reset')}
                </Button>

                <Button variant="primary" type="submit" size="sm">
                    {mode === 'create' ? t('forms:items.buttons.add') : t('forms:items.buttons.edit')}
                </Button>
            </div>
        </div>
    );
}
