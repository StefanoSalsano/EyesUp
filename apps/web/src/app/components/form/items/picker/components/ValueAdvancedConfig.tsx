import React from 'react';
import { useTranslation } from 'react-i18next';
import Label from '@fe/app/components/form/Label';
import { ColumnsEditor } from './ColumnsEditor';
import { ExtrasEditor } from './ExtrasEditor';
import { RowsTable } from './RowsTable';
import {
    PickerConfig,
    PickerNumberDraft,
    ValueFieldErrors,
    PickerExtraType,
} from '../ItemPickerForm.types';

interface ValueAdvancedConfigProps {
  index: number;
  config: PickerConfig;
  bcva: boolean;
  draft: PickerNumberDraft;
  errors: ValueFieldErrors | undefined;
  setDrafts: React.Dispatch<React.SetStateAction<Record<number, PickerNumberDraft>>>;
  updatePickerConfig: (index: number, patch: Partial<PickerConfig>) => void;
  regenPickerRows: (index: number) => void;
  normalizeNumber: (v: unknown) => number;
  onAddColumn: () => void;
  onRemoveColumn: () => void;
  onChangeColumnLabel: (ci: number, val: string) => void;
  onAddExtra: () => void;
  onRemoveExtra: () => void;
  onChangeExtraLabel: (ei: number, val: string) => void;
  onChangeExtraType: (ei: number, type: PickerExtraType) => void;
  onChangeCol: (ri: number, ci: number, val: string) => void;
  onChangeExtra: (ri: number, extraKey: 'extra1' | 'extra2', val: string | number) => void;
}

export function ValueAdvancedConfig({
    index,
    config,
    bcva,
    draft,
    errors,
    setDrafts,
    updatePickerConfig,
    regenPickerRows,
    normalizeNumber,
    onAddColumn,
    onRemoveColumn,
    onChangeColumnLabel,
    onAddExtra,
    onRemoveExtra,
    onChangeExtraLabel,
    onChangeExtraType,
    onChangeCol,
    onChangeExtra,
}: ValueAdvancedConfigProps) {
    const { t } = useTranslation();

    return (
        <div className="mt-4 space-y-4">
            <div className="rounded-xl border bg-white p-5 shadow-sm dark:bg-white/5">
                <div className="mb-4 flex items-center justify-between">
                    <span className="text-xs font-bold tracking-widest text-gray-400 uppercase">
                        {t('forms:items.common.configLabel')}
                    </span>
                </div>
                <div className="grid gap-5 sm:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                        <Label className="block text-[10px] font-bold tracking-wider text-gray-400 uppercase">
                            {t('min')}
                        </Label>
                        <input
                            className="dark:bg-dark-900 focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
                            value={draft.min}
                            onChange={(e) =>
                                setDrafts((p) => ({
                                    ...p,
                                    [index]: { ...draft, min: e.target.value },
                                }))
                            }
                            onBlur={() => {
                                const min = normalizeNumber(draft.min);
                                updatePickerConfig(index, { min });
                                setDrafts((p) => ({
                                    ...p,
                                    [index]: { ...draft, min: String(min) },
                                }));
                                regenPickerRows(index);
                            }}
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label className="block text-[10px] font-bold tracking-wider text-gray-400 uppercase">
                            {t('max')}
                        </Label>
                        <input
                            className="dark:bg-dark-900 focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
                            value={draft.max}
                            onChange={(e) =>
                                setDrafts((p) => ({
                                    ...p,
                                    [index]: { ...draft, max: e.target.value },
                                }))
                            }
                            onBlur={() => {
                                const max = normalizeNumber(draft.max);
                                updatePickerConfig(index, { max });
                                setDrafts((p) => ({
                                    ...p,
                                    [index]: { ...draft, max: String(max) },
                                }));
                                regenPickerRows(index);
                            }}
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label className="block text-[10px] font-bold tracking-wider text-gray-400 uppercase">
                            {t('interval')}
                        </Label>
                        <input
                            className="dark:bg-dark-900 focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
                            value={draft.interval}
                            onChange={(e) =>
                                setDrafts((p) => ({
                                    ...p,
                                    [index]: { ...draft, interval: e.target.value },
                                }))
                            }
                            onBlur={() => {
                                const parsed = normalizeNumber(draft.interval);
                                const interval = Math.max(0.0001, parsed || config.interval || 0.1);
                                updatePickerConfig(index, { interval });
                                setDrafts((p) => ({
                                    ...p,
                                    [index]: { ...draft, interval: String(interval) },
                                }));
                                regenPickerRows(index);
                            }}
                        />
                    </div>
                </div>
            </div>

            <ColumnsEditor
                columns={config.columns}
                error={errors?.config?.columns}
                onAdd={onAddColumn}
                onRemove={onRemoveColumn}
                onChangeLabel={onChangeColumnLabel}
            />

            <ExtrasEditor
                extras={config.extras}
                bcvaLocked={bcva}
                onAdd={onAddExtra}
                onRemove={onRemoveExtra}
                onChangeLabel={onChangeExtraLabel}
                onChangeType={onChangeExtraType}
            />

            <div className="rounded-lg border p-3 shadow-sm">
                <div className="mb-2 flex items-center justify-between">
                    <div className="text-sm font-semibold">{t('rows')}</div>
                </div>

                <RowsTable
                    columns={config.columns}
                    extras={config.extras}
                    rows={config.rows}
                    bcvaDisableExtras={bcva}
                    onChangeCol={onChangeCol}
                    onChangeExtra={onChangeExtra}
                />

                {errors?.config?.rows && <p className="mt-2 text-sm text-red-600">{errors.config.rows}</p>}
            </div>
        </div>
    );
}
