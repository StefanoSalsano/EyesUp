import React from 'react';
import { useTranslation } from 'react-i18next';
import { TrashBinIcon, PlusIcon, FolderIcon, MenuIcon } from '@fe/app/icons';
import Label from '@fe/app/components/form/Label';
import Select from '@fe/app/components/form/Select';
import { ChildItemState, ChildItemType, ItemValueType, ChildError, ItemValueState } from '../ItemFatherForm.types';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    SortableContext,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';

interface ChildItemCardProps {
    id: string;
    index: number;
    child: ChildItemState;
    onChangeLabel: (v: string) => void;
    onChangeType: (v: ChildItemType) => void;
    onRemove: () => void;
    onAddValue: () => void;
    onRemoveValue: (vi: number) => void;
    onChangeValueLabel: (vi: number, v: string) => void;
    onChangeValueType: (vi: number, v: ItemValueType) => void;
    errors?: ChildError;
}

export function ChildItemCard({
    id,
    index,
    child,
    onChangeLabel,
    onChangeType,
    onRemove,
    onAddValue,
    onRemoveValue,
    onChangeValueLabel,
    onChangeValueType,
    errors
}: ChildItemCardProps) {
    const { t } = useTranslation();
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id,
        data: { type: 'child', index }
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : undefined,
        opacity: isDragging ? 0.5 : 1,
    };

    const inputClasses = "dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30";

    return (
        <div
            ref={setNodeRef}
            style={style}
            className="group border-gray-200 bg-gray-50/50 p-5 transition-all dark:border-gray-800 dark:bg-white/2 rounded-2xl border"
        >
            {/* Header / Child Info */}
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    {/* Drag Handle for Child Card */}
                    <div
                        {...attributes}
                        {...listeners}
                        className="hover:text-brand-600 flex h-8 w-8 cursor-grab items-center justify-center rounded text-gray-700 active:cursor-grabbing"
                        title={t('forms:items.common.dragToReorder')}
                    >
                        <MenuIcon className="h-6 w-6" />
                    </div>
                    <div className="bg-brand-500/10 text-brand-500 flex h-10 w-10 items-center justify-center rounded-xl">
                        <FolderIcon className="h-5 w-5" />
                    </div>
                    <div>
                        <span className="text-xs font-bold tracking-widest text-gray-400 uppercase">
                            Item # {index + 1}
                        </span>
                        <h4 className="text-sm font-bold text-gray-800 dark:text-white/90">
                            {child.label || "Nuovo Item"}
                        </h4>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onRemove}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-500 transition-all hover:bg-red-500 hover:text-white dark:border-red-900/30 dark:bg-red-500/10"
                >
                    <TrashBinIcon className="h-4 w-4" />
                </button>
            </div>

            <div className="grid gap-6 md:grid-cols-12">
                <div className="md:col-span-8">
                    <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
                        {t('label')}
                    </Label>
                    <input
                        className={inputClasses}
                        value={child.label}
                        onChange={(e) => onChangeLabel(e.target.value)}
                        placeholder="Es. FAMILIARE"
                    />
                    {errors?.label && <p className="mt-1 text-xs text-red-500">{errors.label}</p>}
                </div>
                <div className="md:col-span-4">
                    <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
                        {t('type')}
                    </Label>
                    <Select
                        options={[
                            { value: 'list', label: 'Lista' },
                            { value: 'text', label: 'Testo' },
                            { value: 'input', label: 'Input' },
                            { value: 'picker', label: 'Picker' },
                        ]}
                        defaultValue={child.type}
                        onChange={(v) => onChangeType(v as ChildItemType)}
                        className="w-full"
                    />
                </div>
            </div>

            {/* Values Section */}
            {(child.type === 'list' || child.type === 'picker') && (
                <div className="mt-8 space-y-4">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2 dark:border-gray-800">
                        <h5 className="text-xs font-bold tracking-widest text-gray-400 uppercase">
                            {t('forms:items.father.values')}
                        </h5>
                        <button
                            type="button"
                            onClick={onAddValue}
                            className="text-brand-500 flex items-center gap-1 text-xs font-bold uppercase transition-all hover:translate-x-1"
                        >
                            <PlusIcon className="h-4 w-4" />
                            {t('forms:items.father.addValue')}
                        </button>
                    </div>

                    <div className="space-y-3">
                        <SortableContext
                            items={child.values.map(v => v.dndId)}
                            strategy={verticalListSortingStrategy}
                        >
                            {child.values.map((val, vi) => (
                                <SortableChildValueRow
                                    key={val.dndId}
                                    id={val.dndId}
                                    val={val}
                                    vi={vi}
                                    childIndex={index}
                                    onChangeValueLabel={onChangeValueLabel}
                                    onChangeValueType={onChangeValueType}
                                    onRemoveValue={onRemoveValue}
                                    error={errors?.values?.[vi]}
                                />
                            ))}
                        </SortableContext>
                    </div>
                </div>
            )}
        </div>
    );
}

interface SortableChildValueRowProps {
    id: string;
    val: ItemValueState;
    vi: number;
    childIndex: number;
    onChangeValueLabel: (vi: number, v: string) => void;
    onChangeValueType: (vi: number, v: ItemValueType) => void;
    onRemoveValue: (vi: number) => void;
    error?: { label?: string; type?: string };
}

function SortableChildValueRow({
    id,
    val,
    vi,
    childIndex,
    onChangeValueLabel,
    onChangeValueType,
    onRemoveValue,
    error,
}: SortableChildValueRowProps) {
    const { t } = useTranslation();
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id,
        data: { type: 'value', childIndex, index: vi }
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : undefined,
        opacity: isDragging ? 0.5 : 1,
    };

    const inputClasses = "dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30";

    return (
        <div
            ref={setNodeRef}
            style={style}
            className="flex gap-4 items-end animate-in fade-in slide-in-from-top-1 duration-200"
        >
            <div
                {...attributes}
                {...listeners}
                className="hover:text-brand-600 mb-2 flex h-8 w-8 cursor-grab items-center justify-center rounded text-gray-400 active:cursor-grabbing"
                title={t('forms:items.common.dragToReorder')}
            >
                <MenuIcon className="h-5 w-5" />
            </div>
            <div className="flex-1">
                <input
                    className={inputClasses}
                    value={val.label}
                    onChange={(e) => onChangeValueLabel(vi, e.target.value)}
                    placeholder="Etichetta Valore"
                />
                {error?.label && (
                    <p className="mt-1 text-xs text-red-500">{error.label}</p>
                )}
            </div>
            <div className="w-48">
                <Select
                    options={[
                        { value: 'checkbutton', label: 'Check' },
                        { value: 'checkbutton_year', label: 'Check + Anno' },
                        { value: 'checkbutton_text', label: 'Check + Testo' },
                        { value: 'note', label: 'Nota' },
                    ]}
                    defaultValue={val.type}
                    onChange={(v) => onChangeValueType(vi, v as ItemValueType)}
                    className="w-full"
                />
            </div>
            <button
                type="button"
                onClick={() => onRemoveValue(vi)}
                className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:border-red-200 hover:bg-red-50 hover:text-red-500 transition-all dark:border-gray-800 dark:hover:bg-red-500/10"
            >
                <TrashBinIcon className="h-4 w-4" />
            </button>
        </div>
    );
}
