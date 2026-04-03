import React from 'react';
import { useTranslation } from 'react-i18next';
import { EyeScope } from '@eyesup/contracts';
import Label from '@fe/app/components/form/Label';
import Select from '@fe/app/components/form/Select';
import Switch from '@fe/app/components/form/switch/Switch';

interface GeneralInfoSectionProps {
  itemLabel: string;
  eyeScope: EyeScope;
  setItemLabel: (v: string) => void;
  setEyeScope: (v: EyeScope) => void;
  error?: string;
  placeholder?: string;
  hideEyeScope?: boolean;
  isPersistent?: boolean;
  setIsPersistent?: (v: boolean) => void;
  isRequired?: boolean;
  setIsRequired?: (v: boolean) => void;
}

export function GeneralInfoSection({
  itemLabel,
  eyeScope,
  setItemLabel,
  setEyeScope,
  error,
  placeholder,
  hideEyeScope = false,
  isPersistent,
  setIsPersistent,
  isRequired,
  setIsRequired,
}: GeneralInfoSectionProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col p-5 lg:p-6">
      <h3 className="mb-5 flex items-center gap-2 text-sm font-bold tracking-widest text-gray-400 uppercase">
        <span className="bg-brand-500 h-1 w-4 rounded-full"></span>
        {t('forms:items.common.generalInfo')}
      </h3>
      <div className="grid gap-6 md:grid-cols-12">
        <div className={hideEyeScope ? 'md:col-span-12' : 'md:col-span-6 lg:col-span-6'}>
          <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
            {t('label')}
          </Label>
          <input
            className="dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
            value={itemLabel}
            onChange={(e) => setItemLabel(e.target.value)}
            placeholder={placeholder ?? t('forms:items.picker.placeholderItem')}
          />
          {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        </div>
        {!hideEyeScope && (
          <div className="md:col-span-3 lg:col-span-3">
            <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
              {t('eyeScope')}
            </Label>
            <Select
              options={[
                { value: EyeScope.double, label: t('forms:items.common.separateEyes') },
                { value: EyeScope.single, label: t('forms:items.common.bothEyes') },
              ]}
              defaultValue={eyeScope}
              placeholder={t('select')}
              className="w-full"
              onChange={(e) => setEyeScope(e as EyeScope)}
            />
          </div>
        )}
      </div>
      {(setIsPersistent || setIsRequired) && (
        <div className="mt-5 flex items-center gap-8 border-t border-gray-100 pt-5 dark:border-gray-800">
          {setIsPersistent && (
            <Switch
              label={t('forms:items.common.isPersistent')}
              defaultChecked={!!isPersistent}
              onChange={setIsPersistent}
            />
          )}
          {setIsRequired && (
            <Switch
              label={t('forms:items.common.isRequired')}
              defaultChecked={!!isRequired}
              onChange={setIsRequired}
            />
          )}
        </div>
      )}
    </div>
  );
}
